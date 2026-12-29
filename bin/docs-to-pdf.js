#!/usr/bin/env node
'use strict';

const os = require('node:os');
const { spawn } = require('node:child_process');
const { ensureBinary } = require('../lib/binary');

async function main() {
  const binaryPath = await ensureBinary();
  const child = spawn(binaryPath, process.argv.slice(2), { stdio: 'inherit' });

  const forwardSignal = (sig) => {
    if (!child.killed) {
      try {
        child.kill(sig);
      } catch {
        // Child may already have exited
      }
    }
  };
  process.on('SIGINT', forwardSignal);
  process.on('SIGTERM', forwardSignal);

  const cleanupSignals = () => {
    process.off('SIGINT', forwardSignal);
    process.off('SIGTERM', forwardSignal);
  };

  await new Promise((resolve) => {
    child.on('error', (err) => {
      cleanupSignals();
      process.stderr.write(`docs-to-pdf: failed to execute '${binaryPath}': ${err.message}\n`);
      process.exitCode = 1;
      resolve();
    });
    child.on('close', (code, signal) => {
      cleanupSignals();
      if (signal) {
        const sigNum = os.constants.signals?.[signal] ?? 1;
        process.exitCode = 128 + sigNum;
      } else {
        process.exitCode = code ?? 1;
      }
      resolve();
    });
  });
}

main().catch((err) => {
  process.stderr.write(`docs-to-pdf: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
