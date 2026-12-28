#!/usr/bin/env node
'use strict';

const { spawnSync } = require('node:child_process');
const { ensureBinarySync } = require('../lib/binary');

async function main() {
  let binaryPath;
  try {
    binaryPath = await ensureBinarySync();
  } catch (err) {
    process.stderr.write(`docs-to-pdf: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  }

  const result = spawnSync(binaryPath, process.argv.slice(2), {
    stdio: 'inherit',
  });

  if (result.error) {
    process.stderr.write(`docs-to-pdf: failed to execute '${binaryPath}': ${result.error.message}\n`);
    process.exit(1);
  }

  if (result.signal) {
    process.kill(process.pid, result.signal);
    return;
  }

  process.exit(result.status ?? 1);
}

main();
