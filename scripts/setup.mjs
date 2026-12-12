#!/usr/bin/env node
// One-click cross-platform setup for Liquid Glass UI (agy-liquid-glass-input):
// 1. Builds production bundles (dist/host-runtime.js, Userscript, Sidecar Studio HTML)
// 2. Installs plugin to ~/.gemini/config/plugins/agy-liquid-glass-input
// 3. Configures non-invasive user shortcut CDP flag (--remote-debugging-port=9339) unless --no-autostart
// 4. Immediately attaches & hot-reloads any currently running Antigravity window!

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_DEBUG_PORT, PLUGIN_ID, PLUGIN_VERSION } from '../src/shared/schema.mjs';
import { ConfigStore, resolveDefaultDataDir } from '../src/server/store.mjs';
import { EphemeralCdpBridge } from '../sidecars/liquid_glass_studio/cdp-bridge.mjs';
import { enableAutostart } from './autostart.mjs';
import { installLocal } from './install-local.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const skipAutostart = process.argv.includes('--no-autostart');
const portArgIdx = process.argv.indexOf('--port');
const cliPort = portArgIdx >= 0 ? Number(process.argv[portArgIdx + 1]) : NaN;

// Friendly Node.js version guard (>= 18.18.0 required)
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
if (nodeMajor < 18 || (nodeMajor === 18 && nodeMinor < 18)) {
  console.error(`[ERROR] Node.js >= 18.18.0 is required (current: v${process.versions.node}).`);
  console.error('Download Node.js LTS from https://nodejs.org/ and re-run setup.');
  process.exit(1);
}

console.log(`\n============================================================`);
console.log(`  Liquid Glass UI (${PLUGIN_ID}) v${PLUGIN_VERSION} — One-Click Setup`);
console.log(`============================================================\n`);

// Step 1 & 2: Build & Install to ~/.gemini/config/plugins/agy-liquid-glass-input
const installRes = installLocal();
console.log(`[1/3] Installed plugin -> ${installRes.targetDir}`);
if (installRes.disabledInHostConfig) {
  console.warn(`      [WARN] ${PLUGIN_ID} is currently disabled in ~/.gemini/config/config.json.`);
  console.warn(`             Enable "Liquid Glass UI" in Antigravity Plugins Manager so the sidecar auto-starts.`);
}

// Step 3: Ensure user launch shortcut includes --remote-debugging-port
const dataDir = resolveDefaultDataDir();
const store = new ConfigStore(dataDir);
const port =
  Number.isInteger(cliPort) && cliPort >= 1024 && cliPort <= 65535
    ? cliPort
    : store.getConfig().debugPort || DEFAULT_DEBUG_PORT;
if (Number.isInteger(cliPort) && cliPort >= 1024 && cliPort <= 65535 && store.getConfig().debugPort !== cliPort) {
  store.updateConfig({ debugPort: cliPort });
}

if (!skipAutostart) {
  const autoRes = enableAutostart({ port });
  if (autoRes.updated?.length > 0) {
    console.log(`[2/3] Enabled auto-connect flag (${autoRes.flag}) on: ${autoRes.updated.join(', ')}`);
  } else if (autoRes.alreadyConfigured?.length > 0) {
    console.log(`[2/3] Shortcut already configured for CDP auto-connect.`);
  } else if (autoRes.note) {
    console.log(`[2/3] ${autoRes.note}`);
  }
} else {
  console.log(`[2/3] Skipped shortcut update (--no-autostart).`);
}

// Step 4: Live-attach to running Antigravity instance if open
let serverInfo = null;
try {
  const infoPath = join(dataDir, 'server_info.json');
  if (existsSync(infoPath)) serverInfo = JSON.parse(readFileSync(infoPath, 'utf8'));
} catch {
  /* ignore */
}

const bundlePath = join(ROOT, 'dist', 'host-runtime.js');
const cdp = new EphemeralCdpBridge({
  getRuntimeBundle: () => (existsSync(bundlePath) ? readFileSync(bundlePath, 'utf8') : ''),
  getConfig: () => store.getConfig(),
  sidecarOrigin: serverInfo?.origin || '',
  sidecarToken: serverInfo?.token || '',
  port,
});

const attachStatus = await cdp.attachAll({ forceReload: true });
if (attachStatus.attachedTargets > 0) {
  console.log(`[3/3] Live-attached to ${attachStatus.attachedTargets} running Antigravity window(s) on port ${attachStatus.port}!`);
  console.log(`\nSetup complete! Liquid Glass UI is now active globally.`);
  console.log(`  - Toggle Floating Control Center: Ctrl + Alt + G`);
  console.log(`  - Emergency Native Restore:       Ctrl + Alt + Shift + L\n`);
} else {
  console.log(`[3/3] Plugin installed and ready. (No active Antigravity CDP window detected right now.)`);
  console.log(`\nNext step: Restart Antigravity from its shortcut (or launch with --remote-debugging-port=${port}).`);
  console.log(`The Liquid Glass UI background sidecar will attach automatically on startup!\n`);
}
