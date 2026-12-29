'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const pkg = require('../package.json');

// Lazy-loaded only on cache miss / download so normal CLI launches skip OpenSSL/HTTP init (~15-25 ms faster).
let cryptoModule = null;
let httpModule = null;
let httpsModule = null;
function getCrypto() {
  cryptoModule ??= require('node:crypto');
  return cryptoModule;
}
function getHttpClient(protocol) {
  if (protocol === 'http:') {
    httpModule ??= require('node:http');
    return httpModule;
  }
  httpsModule ??= require('node:https');
  return httpsModule;
}

const REPO = 'jean-humann/docs-to-pdf';
const MAX_REDIRECTS = 10;
const MAX_BINARY_BYTES = 64 * 1024 * 1024;
const MAX_SUMS_BYTES = 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 60_000;
const SAFE_VERSION_RE = /^[0-9A-Za-z][0-9A-Za-z._+-]{0,63}$/;

const PLATFORM_ARTIFACTS = {
  'linux-x64': 'docs-to-pdf-linux-x86_64',
  'linux-arm64': 'docs-to-pdf-linux-arm64',
  'darwin-arm64': 'docs-to-pdf-macos-arm64',
};

const inFlightDownloads = new Map();

function validateVersion(version) {
  const v = String(version ?? '');
  if (!SAFE_VERSION_RE.test(v) || v.includes('..')) {
    throw new Error(`Invalid version '${v}'`);
  }
  return v;
}

function stripTrailingSlashes(value) {
  let end = value.length;
  while (end > 0 && value.codePointAt(end - 1) === 47) {
    end -= 1;
  }
  return value.slice(0, end);
}

function getArtifactName(platform = process.platform, arch = process.arch) {
  return PLATFORM_ARTIFACTS[`${platform}-${arch}`] || null;
}

function getDownloadBaseUrl(version = pkg.version) {
  const safeVer = validateVersion(version);
  const override = (process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL || '').trim();
  if (override) {
    return stripTrailingSlashes(override);
  }
  return `https://github.com/${REPO}/releases/download/v${safeVer}`;
}

function isLoopbackHost(hostname) {
  const h = hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
}

function isHttpOverrideAllowed(baseUrl) {
  if (!process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL || !baseUrl.startsWith('http://')) {
    return false;
  }
  if (process.env.DOCS_TO_PDF_ALLOW_INSECURE_HTTP === '1') {
    return true;
  }
  try {
    return isLoopbackHost(new URL(baseUrl).hostname);
  } catch {
    return false;
  }
}

function safeHomeDir() {
  try {
    return os.homedir();
  } catch {
    return null;
  }
}

function getTmpCacheDir(version = pkg.version) {
  const safeVer = validateVersion(version);
  const uid = typeof process.getuid === 'function' ? String(process.getuid()) : 'user';
  return path.join(os.tmpdir(), `docs-to-pdf-${uid}`, `v${safeVer}`);
}

function getCacheDir(version = pkg.version) {
  const safeVer = validateVersion(version);
  const explicit = (process.env.DOCS_TO_PDF_CACHE_DIR || '').trim();
  if (explicit) {
    return path.join(explicit, `v${safeVer}`);
  }
  const xdg = (process.env.XDG_CACHE_HOME || '').trim();
  if (xdg) {
    return path.join(xdg, 'docs-to-pdf', `v${safeVer}`);
  }
  const home = safeHomeDir();
  if (home) {
    return path.join(home, '.cache', 'docs-to-pdf', `v${safeVer}`);
  }
  return getTmpCacheDir(safeVer);
}

function isExecutableFile(filePath, requirePrivateOwnership = false) {
  try {
    const stat = requirePrivateOwnership ? fs.lstatSync(filePath) : fs.statSync(filePath);
    if (requirePrivateOwnership && stat.isSymbolicLink()) return false;
    if (!stat.isFile()) return false;
    if (requirePrivateOwnership && typeof process.getuid === 'function') {
      if (stat.uid !== process.getuid()) return false;
      if ((stat.mode & 0o022) !== 0) return false;
    }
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

  // 1. Explicit env override
  const envBin = (process.env.DOCS_TO_PDF_BINARY || '').trim();
  if (envBin) {
    return envBin;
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

    const version = validateVersion(opts.version || pkg.version);

    // 4. User cache directory (used when npm installed with --ignore-scripts or read-only node_modules)
    const cached = path.join(getCacheDir(version), artifact);
    if (isExecutableFile(cached)) {
      return cached;
    }

    // 5. Fallback per-UID tmp cache (verified non-symlink & private ownership)
    const tmpCached = path.join(getTmpCacheDir(version), artifact);
    if (isExecutableFile(tmpCached, true)) {
      return tmpCached;
    }
  }

  return null;
}

function isHexSha256(token) {
  if (token.length !== 64) return false;
  for (let i = 0; i < 64; i += 1) {
    const c = token.codePointAt(i);
    const isDigit = c >= 48 && c <= 57;
    const isLower = c >= 97 && c <= 102;
    const isUpper = c >= 65 && c <= 70;
    if (!isDigit && !isLower && !isUpper) return false;
  }
  return true;
}

function parseSha256Sums(text) {
  const map = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const spaceIdx = line.search(/[ \t]/);
    if (spaceIdx !== 64) continue;
    const hash = line.slice(0, 64);
    if (!isHexSha256(hash)) continue;
    let filePart = line.slice(64).trim();
    if (filePart.startsWith('*')) {
      filePart = filePart.slice(1).trim();
    }
    if (filePart) {
      map.set(path.basename(filePart), hash.toLowerCase());
    }
  }
  return map;
}

function resolveRedirectTarget(location, parsed, urlStr) {
  let nextUrl;
  try {
    nextUrl = new URL(location, parsed);
  } catch {
    throw new Error(`invalid redirect Location '${location}' fetching ${urlStr}`);
  }
  if (parsed.protocol === 'https:' && nextUrl.protocol !== 'https:') {
    throw new Error(`refusing HTTPS-to-${nextUrl.protocol} redirect for ${urlStr}`);
  }
  return nextUrl;
}

function fetchBuffer(urlStr, opts) {
  const { allowHttp, maxBytes, redirectsLeft, deadlineMs } = opts;
  return new Promise((resolve, reject) => {
    let parsed;
    try {
      parsed = new URL(urlStr);
    } catch {
      reject(new Error(`invalid download URL '${urlStr}'`));
      return;
    }

    if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) {
      reject(new Error(`refusing insecure protocol '${parsed.protocol}' for ${urlStr}`));
      return;
    }

    const remainingMs = deadlineMs - Date.now();
    if (remainingMs <= 0) {
      reject(new Error(`timeout fetching ${urlStr}`));
      return;
    }

    let settled = false;
    let wallTimer = null;
    const done = (fn, value) => {
      if (settled) return;
      settled = true;
      if (wallTimer) clearTimeout(wallTimer);
      fn(value);
    };

    const client = getHttpClient(parsed.protocol);
    const req = client.get(
      parsed,
      { headers: { 'User-Agent': `docs-to-pdf-npm/${pkg.version}` } },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirectsLeft <= 0) {
            done(reject, new Error(`too many redirects fetching ${urlStr}`));
            return;
          }
          let nextUrl;
          try {
            nextUrl = resolveRedirectTarget(res.headers.location, parsed, urlStr);
          } catch (err) {
            done(reject, err);
            return;
          }
          done(
            resolve,
            fetchBuffer(nextUrl.toString(), {
              allowHttp: allowHttp && parsed.protocol === 'http:',
              maxBytes,
              redirectsLeft: redirectsLeft - 1,
              deadlineMs,
            }),
          );
          return;
        }
        if (status !== 200) {
          res.resume();
          done(reject, new Error(`HTTP ${status} fetching ${urlStr}`));
          return;
        }
        const chunks = [];
        let total = 0;
        res.on('data', (chunk) => {
          total += chunk.length;
          if (total > maxBytes) {
            req.destroy(new Error(`response exceeds ${maxBytes} bytes fetching ${urlStr}`));
            return;
          }
          chunks.push(chunk);
        });
        res.on('end', () => done(resolve, Buffer.concat(chunks, total)));
        res.on('error', (err) => done(reject, err));
      },
    );
    wallTimer = setTimeout(() => {
      req.destroy(new Error(`timeout fetching ${urlStr}`));
    }, remainingMs);
    req.on('error', (err) => done(reject, err));
    req.setTimeout(remainingMs, () => {
      req.destroy(new Error(`timeout fetching ${urlStr}`));
    });
  });
}

function isSafePrivateDir(dirPath) {
  try {
    const stat = fs.lstatSync(dirPath);
    if (stat.isSymbolicLink() || !stat.isDirectory()) return false;
    if (typeof process.getuid === 'function') {
      if (stat.uid !== process.getuid()) return false;
      if ((stat.mode & 0o022) !== 0) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function writeBinaryAtomically(candidateTargets, artifact, binBuf) {
  const crypto = getCrypto();
  let lastErr;
  for (const target of candidateTargets) {
    const { dir, mode, requirePrivate } = target;
    let tmpPath = null;
    try {
      fs.mkdirSync(dir, { recursive: true, mode });
      if (requirePrivate && !isSafePrivateDir(dir)) {
        throw new Error(`refusing unsafe cache directory '${dir}'`);
      }
      const finalPath = path.join(dir, artifact);
      const rand = crypto.randomBytes(6).toString('hex');
      tmpPath = `${finalPath}.tmp-${process.pid}-${rand}`;
      fs.writeFileSync(tmpPath, binBuf, { mode, flag: 'wx' });
      fs.chmodSync(tmpPath, mode);
      fs.renameSync(tmpPath, finalPath);
      return finalPath;
    } catch (err) {
      lastErr = err;
      if (tmpPath) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // Best-effort temp cleanup
        }
      }
    }
  }
  throw new Error(
    `Downloaded ${artifact} successfully, but failed to write it to disk: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`,
  );
}

async function performDownload(opts) {
  const platform = opts.platform || process.platform;
  const arch = opts.arch || process.arch;
  const version = validateVersion(opts.version || pkg.version);
  const artifact = getArtifactName(platform, arch);

  if (!artifact) {
    throw new Error(
      `Unsupported platform ${platform}/${arch}. Prebuilt binaries are published for: ${Object.keys(PLATFORM_ARTIFACTS).join(', ')}. ` +
        `Build from source with Blood (https://github.com/anomalyco/blood) and set DOCS_TO_PDF_BINARY=/path/to/docs-to-pdf, or use ghcr.io/${REPO}.`,
    );
  }

  const baseUrl = getDownloadBaseUrl(version);
  const allowHttp = isHttpOverrideAllowed(baseUrl);
  const deadlineMs = Date.now() + DOWNLOAD_TIMEOUT_MS;

  const binUrl = `${baseUrl}/${artifact}`;
  const sumsUrl = `${baseUrl}/SHA256SUMS.txt`;

  const [binBuf, sumsBuf] = await Promise.all([
    fetchBuffer(binUrl, { allowHttp, maxBytes: MAX_BINARY_BYTES, redirectsLeft: MAX_REDIRECTS, deadlineMs }),
    fetchBuffer(sumsUrl, { allowHttp, maxBytes: MAX_SUMS_BYTES, redirectsLeft: MAX_REDIRECTS, deadlineMs }),
  ]);

  const checksums = parseSha256Sums(sumsBuf.toString('utf8'));
  const expected = checksums.get(artifact);
  if (!expected) {
    throw new Error(`SHA256SUMS.txt from ${sumsUrl} does not list '${artifact}'`);
  }

  const actual = getCrypto().createHash('sha256').update(binBuf).digest('hex');
  if (actual !== expected) {
    throw new Error(`SHA-256 mismatch for ${artifact}: expected ${expected}, got ${actual}`);
  }

  const pkgRoot = path.resolve(__dirname, '..');
  const candidateTargets = opts.targetDir
    ? [{ dir: opts.targetDir, mode: 0o755, requirePrivate: false }]
    : [
        // 0o755 for package-bundled dir so global `sudo npm install -g` stays executable for non-root users
        { dir: path.join(pkgRoot, 'bin', 'native'), mode: 0o755, requirePrivate: false },
        { dir: getCacheDir(version), mode: 0o700, requirePrivate: false },
        { dir: getTmpCacheDir(version), mode: 0o700, requirePrivate: true },
      ];

  return writeBinaryAtomically(candidateTargets, artifact, binBuf);
}

function downloadBinary(opts = {}) {
  const version = validateVersion(opts.version || pkg.version);
  const key = [
    opts.platform || process.platform,
    opts.arch || process.arch,
    version,
    opts.targetDir || '',
    getDownloadBaseUrl(version),
  ].join('|');

  if (inFlightDownloads.has(key)) {
    return inFlightDownloads.get(key);
  }

  const promise = performDownload({ ...opts, version }).finally(() => {
    inFlightDownloads.delete(key);
  });
  inFlightDownloads.set(key, promise);
  return promise;
}

async function ensureBinary(opts = {}) {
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
  ensureBinary,
};
