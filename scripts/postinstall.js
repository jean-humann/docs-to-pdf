#!/usr/bin/env node
'use strict';

const { downloadBinary, getArtifactName, getBinaryPath } = require('../lib/binary');

async function main() {
  if (process.env.DOCS_TO_PDF_SKIP_DOWNLOAD === '1' || process.env.DOCS_TO_PDF_SKIP_DOWNLOAD === 'true') {
    return;
  }

  if (getBinaryPath()) {
    return;
  }

  const artifact = getArtifactName();
  if (!artifact) {
    process.stderr.write(
      `docs-to-pdf: no prebuilt binary for ${process.platform}/${process.arch}; set DOCS_TO_PDF_BINARY or use Docker.\n`,
    );
    return;
  }

  try {
    await downloadBinary();
  } catch (err) {
    // Don't fail `npm install` in offline environments or before a release's binaries are uploaded;
    // the CLI will retry downloading automatically on first execution.
    process.stderr.write(
      `docs-to-pdf: warning: could not pre-download native binary (${err instanceof Error ? err.message : String(err)}). ` +
        `Will retry on first run (or set DOCS_TO_PDF_BINARY).\n`,
    );
  }
}

main();
