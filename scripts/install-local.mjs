#!/usr/bin/env node
// Real-directory in-place installer for agy-liquid-glass-input -> ~/.gemini/config/plugins/agy-liquid-glass-input
// Overwrites files in-place without deleting root directory (safe on Windows even while Sidecar cwd is active!).

import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLUGIN_ID } from '../src/shared/schema.mjs';
import { buildAll } from './build.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const TARGET_DIR = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_ID);

const COPY_ENTRIES = [
  'plugin.json',
  'package.json',
  'README.md',
  'LICENSE',
  'assets',
  'dist',
  'demo',
  'host',
  'scripts',
  'sidecars',
  'src',
];

export function isPluginDisabledInHostConfig(configPath = join(homedir(), '.gemini', 'config', 'config.json')) {
  try {
    if (!existsSync(configPath)) return false;
    const raw = JSON.parse(readFileSync(configPath, 'utf8'));
    return raw?.plugins?.[PLUGIN_ID]?.enabled === false;
  } catch {
    return false;
  }
}

export function installLocal({ targetDir = TARGET_DIR, skipBuild = false } = {}) {
  if (!skipBuild) buildAll();
  mkdirSync(targetDir, { recursive: true });

  for (const entry of COPY_ENTRIES) {
    const src = join(REPO_ROOT, entry);
    if (!existsSync(src)) continue;
    cpSync(src, join(targetDir, entry), { recursive: true, force: true });
  }

  return {
    targetDir,
    copied: COPY_ENTRIES.filter((e) => existsSync(join(targetDir, e))),
    disabledInHostConfig: isPluginDisabledInHostConfig(),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const res = installLocal();
  console.log(`[install] Synced ${PLUGIN_ID} in-place -> ${res.targetDir}`);
  console.log(`[install] Entries: ${res.copied.join(', ')}`);
}
