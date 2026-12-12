#!/usr/bin/env node
// Clean uninstaller for agy-liquid-glass-input from ~/.gemini/config/plugins/agy-liquid-glass-input.
// Preserves user data directory unless --purge-data is passed.

import { existsSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLUGIN_ID } from '../src/shared/schema.mjs';
import { resolveDefaultDataDir } from '../src/server/store.mjs';

export function uninstallLocal({
  targetDir = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_ID),
  dataDir = resolveDefaultDataDir(),
  purgeData = false,
} = {}) {
  let removedPlugin = false;
  let removedData = false;
  let warning = null;

  if (existsSync(targetDir)) {
    try {
      rmSync(targetDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 });
      removedPlugin = true;
    } catch (err) {
      warning = `Could not fully remove ${targetDir} (${err?.code || err?.message}). Close Antigravity and re-run uninstall.`;
    }
  }

  if (purgeData && existsSync(dataDir)) {
    try {
      rmSync(dataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 120 });
      removedData = true;
    } catch (err) {
      warning = warning || `Could not fully remove ${dataDir} (${err?.code || err?.message}).`;
    }
  }

  return { targetDir, dataDir, removedPlugin, removedData, warning };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const purgeData = process.argv.includes('--purge-data');
  const res = uninstallLocal({ purgeData });
  if (res.removedPlugin) {
    console.log(`[uninstall] Removed plugin directory: ${res.targetDir}`);
  } else if (res.warning) {
    console.warn(`[uninstall] WARNING: ${res.warning}`);
  } else {
    console.log(`[uninstall] Plugin directory not present: ${res.targetDir}`);
  }
  if (purgeData && res.removedData) {
    console.log(`[uninstall] Purged user data directory: ${res.dataDir}`);
  }
}
