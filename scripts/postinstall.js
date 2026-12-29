#!/usr/bin/env node
'use strict';

const { downloadBinary, getArtifactName, getBinaryPath } = require('../lib/binary');

async function main() {
  try {
    if (
      process.env.DOCS_TO_PDF_SKIP_DOWNLOAD === '1' ||
      process.env.DOCS_TO_PDF_SKIP_DOWNLOAD === 'true' ||
      process.env.npm_config_offline === 'true'
    ) {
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

    await downloadBinary();
  } catch (err) {
    // Never fail `npm install` in offline environments or containers without writable HOME;
    // the CLI will retry downloading automatically on first execution.
    process.stderr.write(
      `docs-to-pdf: warning: could not pre-download native binary (${err instanceof Error ? err.message : String(err)}). ` +
        `Will retry on first run (or set DOCS_TO_PDF_BINARY).\n`,
    );
  }
}

main().catch((err) => {
  process.stderr.write(`docs-to-pdf: postinstall warning: ${err instanceof Error ? err.message : String(err)}\n`);
});
