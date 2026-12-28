'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const {
  generatePDF,
  generateDocusaurusPDF,
  buildCoreArgs,
  buildDocusaurusArgs,
  getBinaryPath,
} = require('../../lib/index');
const {
  downloadBinary,
  getArtifactName,
  getDownloadBaseUrl,
  parseSha256Sums,
} = require('../../lib/binary');
const pkg = require('../../package.json');

const ROOT = path.resolve(__dirname, '..', '..');
const CLI_PATH = path.join(ROOT, 'bin', 'docs-to-pdf.js');
const LOCAL_BINARY = path.join(ROOT, 'docs-to-pdf');

test('strict CommonJS CLI loads with --no-experimental-require-module (guards #562)', (t) => {
  if (!fs.existsSync(LOCAL_BINARY)) {
    t.skip('local Blood binary not built yet');
    return;
  }
  const nodeFlags = process.allowedNodeEnvironmentFlags.has('--experimental-require-module')
    ? ['--no-experimental-require-module']
    : [];

  const helpOut = execFileSync(process.execPath, [...nodeFlags, CLI_PATH, '--help'], {
    encoding: 'utf8',
  });
  assert.match(helpOut, /docs-to-pdf v/);
  assert.match(helpOut, /--initialDocURLs/);
  assert.match(helpOut, /--extractIframes/);

  const versOut = execFileSync(process.execPath, [...nodeFlags, CLI_PATH, '--vers'], {
    encoding: 'utf8',
  });
  assert.match(versOut, /docs-to-pdf \d+\.\d+\.\d+/);
  // Matches publish.yml parity check: `./docs-to-pdf --vers | awk '{print $2}'` === package.json version
  assert.equal(versOut.trim().split(/\s+/)[1], pkg.version);
});

test('buildCoreArgs & buildDocusaurusArgs map all v1/v2 options accurately', () => {
  const args = buildDocusaurusArgs({
    version: 3,
    docsDir: './build',
    outputPDFFilename: 'out.pdf',
    paperFormat: 'Letter',
    pdfMargin: { top: '10mm' },
    excludeSelectors: [],
    coverTitle: 'My Docs',
    excludeCoverPageHeaderFooter: true,
    openDetail: false,
    extractIframes: true,
    includeSiteCss: true,
    httpAuthUser: 'alice',
    httpAuthPassword: 'secret',
  });

  assert.equal(args[0], 'docusaurus');
  assert.ok(args.includes('--version'));
  assert.ok(args.includes('3'));
  assert.ok(args.includes('--docsDir'));
  assert.ok(args.includes('./build'));

  // Partial PDFMarginObject must default omitted sides to 0 (matching Puppeteer v1)
  const mIdx = args.indexOf('--pdfMargin');
  assert.equal(args[mIdx + 1], '10mm,0,0,0');

  // Empty excludeSelectors array must be preserved to override Docusaurus defaults
  const exIdx = args.indexOf('--excludeSelectors');
  assert.equal(args[exIdx + 1], '');

  // Empty {} pdfMargin should omit --pdfMargin; numeric 0 should be preserved
  assert.ok(!buildCoreArgs({ pdfMargin: {} }).includes('--pdfMargin'));
  const zeroArgs = buildCoreArgs({ pdfMargin: 0 });
  assert.equal(zeroArgs[zeroArgs.indexOf('--pdfMargin') + 1], '0');

  assert.ok(args.includes('--excludeCoverPageHeaderFooter'));
  assert.ok(args.includes('--noOpenDetail'));
  assert.ok(args.includes('--extractIframes'));
  assert.ok(args.includes('--includeSiteCss'));

  // Empty tocTitle / cssStyle strings must be preserved as explicit overrides
  const emptyStrArgs = buildCoreArgs({ tocTitle: '', cssStyle: '' });
  assert.equal(emptyStrArgs[emptyStrArgs.indexOf('--tocTitle') + 1], '');
  assert.equal(emptyStrArgs[emptyStrArgs.indexOf('--cssStyle') + 1], '');

  assert.throws(
    () => buildCoreArgs({ pdfFormat: 'A4' }),
    /--pdfFormat is deprecated/,
  );
});

test('binary downloader validates versions and blocks non-loopback HTTP overrides by default', async () => {
  assert.throws(() => getDownloadBaseUrl('../evil'), /Invalid version/);
  assert.throws(() => getDownloadBaseUrl('2.0.0/../../x'), /Invalid version/);

  const prevBase = process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL;
  const prevInsecure = process.env.DOCS_TO_PDF_ALLOW_INSECURE_HTTP;
  process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL = 'http://example.com/releases';
  delete process.env.DOCS_TO_PDF_ALLOW_INSECURE_HTTP;
  try {
    await assert.rejects(
      () => downloadBinary({ platform: 'linux', arch: 'x64' }),
      /refusing insecure protocol/,
    );
  } finally {
    if (prevBase === undefined) {
      delete process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL;
    } else {
      process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL = prevBase;
    }
    if (prevInsecure !== undefined) {
      process.env.DOCS_TO_PDF_ALLOW_INSECURE_HTTP = prevInsecure;
    }
  }
});

test('parseSha256Sums parses standard sha256sum output linearly', () => {
  const digest = 'a'.repeat(64);
  const map = parseSha256Sums(
    `${digest}  docs-to-pdf-linux-x86_64\n# comment\n${'b'.repeat(64)} *bin/docs-to-pdf-macos-arm64\ninvalid-line\n`,
  );
  assert.equal(map.get('docs-to-pdf-linux-x86_64'), digest);
  assert.equal(map.get('docs-to-pdf-macos-arm64'), 'b'.repeat(64));
  assert.equal(map.size, 2);
});

test('downloadBinary verifies SHA-256 checksum and rejects tampered payloads', async () => {
  const fakePayload = Buffer.from('#!/bin/sh\necho ok\n', 'utf8');
  const validHash = crypto.createHash('sha256').update(fakePayload).digest('hex');
  const artifact = getArtifactName('linux', 'x64');
  assert.equal(artifact, 'docs-to-pdf-linux-x86_64');

  let serveBadHash = false;
  const server = http.createServer((req, res) => {
    if (req.url === `/${artifact}`) {
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.end(fakePayload);
      return;
    }
    if (req.url === '/SHA256SUMS.txt') {
      const h = serveBadHash ? '0'.repeat(64) : validHash;
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(`${h}  ${artifact}\n`);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtp-npm-test-'));
  const prevBase = process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL;
  process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL = `http://127.0.0.1:${port}`;

  try {
    const binPath = await downloadBinary({
      platform: 'linux',
      arch: 'x64',
      targetDir: tmpDir,
    });
    assert.ok(fs.existsSync(binPath));
    assert.deepEqual(fs.readFileSync(binPath), fakePayload);

    serveBadHash = true;
    await assert.rejects(
      () => downloadBinary({ platform: 'linux', arch: 'x64', targetDir: tmpDir }),
      /SHA-256 mismatch/,
    );
  } finally {
    if (prevBase === undefined) {
      delete process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL;
    } else {
      process.env.DOCS_TO_PDF_DOWNLOAD_BASE_URL = prevBase;
    }
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('programmatic API redacts httpAuthPassword on failure and renders real PDF 1.7 from --docsDir', async (t) => {
  if (!getBinaryPath()) {
    t.skip('local Blood binary not built yet');
    return;
  }

  // Error path must never leak --httpAuthPassword, --httpAuthUser, or URL userinfo (including comma-separated multi-URLs)
  await assert.rejects(
    () =>
      generatePDF({
        initialDocURLs: [
          'https://URL_USER_999:URL_PASS_999@docs.example.com/intro',
          'https://URL_USER_222:URL_PASS_222@docs.example.com/guide',
        ],
        paperFormat: 'NOT_A_FORMAT',
        httpAuthUser: 'SECRET_USER_999',
        httpAuthPassword: 'SUPER_SECRET_PASSWORD_123',
      }),
    (err) => {
      assert.ok(!err.message.includes('SUPER_SECRET_PASSWORD_123'));
      assert.ok(!err.message.includes('SECRET_USER_999'));
      assert.ok(!err.message.includes('URL_USER_999'));
      assert.ok(!err.message.includes('URL_PASS_999'));
      assert.ok(!err.message.includes('URL_USER_222'));
      assert.ok(!err.message.includes('URL_PASS_222'));
      return true;
    },
  );
  await assert.rejects(
    () => generatePDF({ httpAuthUser: 'alice', httpAuthPassword: 'secret' }),
    /requires initialDocURLs or docsDir/,
  );

  // Happy path renders valid %PDF-1.7
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtp-e2e-npm-'));
  try {
    const docsIntro = path.join(tmpDir, 'site', 'docs', 'intro');
    fs.mkdirSync(docsIntro, { recursive: true });
    fs.writeFileSync(
      path.join(docsIntro, 'index.html'),
      '<!DOCTYPE html><html><head><title>NPM Continuity</title></head><body><article><h1>NPM Wrapper Works</h1><p>Powered by Pure Blood + bloodpdf.</p></article></body></html>',
    );
    const outPdf = path.join(tmpDir, 'out.pdf');

    await generateDocusaurusPDF({
      version: 3,
      docsDir: path.join(tmpDir, 'site'),
      coverTitle: 'NPM Wrapper Test',
      outputPDFFilename: outPdf,
      json: true,
    });

    const bytes = fs.readFileSync(outPdf);
    assert.ok(bytes.length > 1000);
    assert.equal(bytes.subarray(0, 8).toString('ascii'), '%PDF-1.7');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
