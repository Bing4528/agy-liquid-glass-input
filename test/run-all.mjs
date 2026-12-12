#!/usr/bin/env node
// Unified test runner: build -> unit tests -> server integration tests -> browser E2E tests.
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from '../scripts/build.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

console.log('=== [1/3] Building plugin bundles ===');
buildAll();

console.log('=== [2/3] Running unit & server integration tests ===');
const res = spawnSync(
  process.execPath,
  ['--test', join(__dirname, 'unit.test.mjs'), join(__dirname, 'server.test.mjs')],
  { stdio: 'inherit', cwd: ROOT },
);
if (res.status !== 0) {
  process.exit(res.status || 1);
}

console.log('=== [3/3] Running headless Chromium E2E tests ===');
const e2eArgs = [join(__dirname, 'browser-e2e.mjs')];
if (process.env.LGC_SCREENSHOT_DIR) e2eArgs.push(process.env.LGC_SCREENSHOT_DIR);
const e2e = spawnSync(process.execPath, e2eArgs, { stdio: 'inherit', cwd: ROOT });
if (e2e.status !== 0) {
  process.exit(e2e.status || 1);
}

console.log('\nALL TESTS PASSED!');
