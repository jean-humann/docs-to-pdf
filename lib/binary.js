'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');

const pkg = require('../package.json');

const REPO = 'jean-humann/docs-to-pdf';
const MAX_REDIRECTS = 10;

const PLATFORM_ARTIFACTS = {
  'linux-x64': 'docs-to-pdf-linux-x86_64',
  'linux-arm64': 'docs-to-pdf-linux-arm64',
  'darwin-arm64': 'docs-to-pdf-macos-arm64',
};

function getArtifactName(platform = process.platform, arch = process.arch) {
  const key = `${platform}-${arch}`;
  return PLATFORM_ARTIFACTS[key] || null;
}

function getDownloadBaseUrl(version = pkg.version) {
  if (process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL) {
    return process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL.replace(/\/+$/, '');
  }
  return `https://github.com/${REPO}/releases/download/v${version}`;
}

function getCacheDir(version = pkg.version) {
  if (process.env.DOCS_TO_PDF_CACHE_DIR) {
    return path.join(process.env.DOCS_TO_PDF_CACHE_DIR, `v${version}`);
  }
  const base =
    process.env.XDG_CACHE_HOME ||
    path.join(os.homedir(), '.cache');
  return path.join(base, 'docs-to-pdf', `v${version}`);
}

function isExecutableFile(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
    if (process.platform !== 'win32') {
      fs.accessSync(filePath, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function getBinaryPath(opts = {}) {
  const platform = opts.platform || process.platform;
  const arch = opts.arch || process.arch;
  const version = opts.version || pkg.version;

  // 1. Explicit env override
  if (process.env.DOCS_TO_PDF_BINARY) {
    return process.env.DOCS_TO_PDF_BINARY;
  }

  const pkgRoot = path.resolve(__dirname, '..');
  const artifact = getArtifactName(platform, arch);

  // 2. Local repo build (dev / CI checkout)
  const localDevBin = path.join(pkgRoot, 'docs-to-pdf');
  if (isExecutableFile(localDevBin)) {
    return localDevBin;
  }

  // 3. Package-bundled native binary (downloaded during postinstall)
  if (artifact) {
    const bundled = path.join(pkgRoot, 'bin', 'native', artifact);
    if (isExecutableFile(bundled)) {
      return bundled;
    }

    // 4. User cache directory (used when npm installed with --ignore-scripts or read-only node_modules)
    const cached = path.join(getCacheDir(version), artifact);
    if (isExecutableFile(cached)) {
      return cached;
    }
  }

  return null;
}

function fetchBuffer(url, redirectsLeft = MAX_REDIRECTS) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('http://') ? http : https;
    const req = client.get(
      url,
      { headers: { 'User-Agent': `docs-to-pdf-npm/${pkg.version}` } },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error(`too many redirects fetching ${url}`));
            return;
          }
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(fetchBuffer(nextUrl, redirectsLeft - 1));
          return;
        }
        if (status !== 200) {
          res.resume();
          reject(new Error(`HTTP ${status} fetching ${url}`));
          return;
        }
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolve(Buffer.concat(chunks)));
        res.on('error', reject);
      },
    );
    req.on('error', reject);
    req.setTimeout(60000, () => {
      req.destroy(new Error(`timeout fetching ${url}`));
    });
  });
}

function parseSha256Sums(text) {
  const map = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^([a-fA-F0-9]{64})\s+\*?(.+)$/.exec(line);
    if (match) {
      map.set(path.basename(match[2].trim()), match[1].toLowerCase());
    }
  }
  return map;
}

async function downloadBinary(opts = {}) {
  const platform = opts.platform || process.platform;
  const arch = opts.arch || process.arch;
  const version = opts.version || pkg.version;
  const artifact = getArtifactName(platform, arch);

  if (!artifact) {
    throw new Error(
      `Unsupported platform ${platform}/${arch}. Prebuilt binaries are published for: ${Object.keys(PLATFORM_ARTIFACTS).join(', ')}. ` +
        `You can build from source with Blood (https://github.com/anomalyco/blood) and set DOCS_TO_PDF_BINARY=/path/to/docs-to-pdf, or use the Docker image ghcr.io/${REPO}.`,
    );
  }

  const baseUrl = getDownloadBaseUrl(version);
  const binUrl = `${baseUrl}/${artifact}`;
  const sumsUrl = `${baseUrl}/SHA256SUMS.txt`;

  const [binBuf, sumsBuf] = await Promise.all([
    fetchBuffer(binUrl),
    fetchBuffer(sumsUrl),
  ]);

  const checksums = parseSha256Sums(sumsBuf.toString('utf8'));
  const expected = checksums.get(artifact);
  if (!expected) {
    throw new Error(`SHA256SUMS.txt from ${sumsUrl} does not list '${artifact}'`);
  }

  const actual = crypto.createHash('sha256').update(binBuf).digest('hex');
  if (actual !== expected) {
    throw new Error(
      `SHA-256 mismatch for ${artifact}: expected ${expected}, got ${actual}`,
    );
  }

  // Prefer package directory when writable (postinstall), fall back to user cache (read-only global installs)
  const pkgRoot = path.resolve(__dirname, '..');
  const candidateDirs = opts.targetDir
    ? [opts.targetDir]
    : [path.join(pkgRoot, 'bin', 'native'), getCacheDir(version)];

  let lastErr;
  for (const dir of candidateDirs) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const finalPath = path.join(dir, artifact);
      const tmpPath = `${finalPath}.tmp-${process.pid}-${Date.now()}`;
      fs.writeFileSync(tmpPath, binBuf, { mode: 0o755 });
      fs.chmodSync(tmpPath, 0o755);
      fs.renameSync(tmpPath, finalPath);
      return finalPath;
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    `Downloaded ${artifact} successfully, but failed to write it to disk: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`,
  );
}

async function ensureBinarySync(opts = {}) {
  const existing = getBinaryPath(opts);
  if (existing) {
    return existing;
  }
  return downloadBinary(opts);
}

module.exports = {
  PLATFORM_ARTIFACTS,
  getArtifactName,
  getBinaryPath,
  getCacheDir,
  getDownloadBaseUrl,
  parseSha256Sums,
  downloadBinary,
  ensureBinarySync,
};
