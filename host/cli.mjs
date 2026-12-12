#!/usr/bin/env node
// Safe CLI utility for Liquid Glass UI (agy-liquid-glass-input).
// Commands: status | attach | detach | preset <id> | reset | enable-autostart | disable-autostart

import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ConfigStore, resolveDefaultDataDir } from '../src/server/store.mjs';
import { EphemeralCdpBridge, readDevToolsActivePort } from '../sidecars/liquid_glass_studio/cdp-bridge.mjs';
import { DEFAULT_DEBUG_PORT, PLUGIN_ID, PLUGIN_VERSION } from '../src/shared/schema.mjs';
import { disableAutostart, enableAutostart } from '../scripts/autostart.mjs';
import { isPluginDisabledInHostConfig } from '../scripts/install-local.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(__dirname, '..');
const RUNTIME_BUNDLE_PATH = join(PLUGIN_ROOT, 'dist', 'host-runtime.js');

const cmd = String(process.argv[2] || 'status').trim().toLowerCase();
const arg = process.argv[3];

const dataDir = resolveDefaultDataDir();
const store = new ConfigStore(dataDir);

let serverInfo = null;
try {
  const infoPath = join(dataDir, 'server_info.json');
  if (existsSync(infoPath)) {
    serverInfo = JSON.parse(readFileSync(infoPath, 'utf8'));
  }
} catch {
  /* ignore */
}

const cdp = new EphemeralCdpBridge({
  getRuntimeBundle: () => (existsSync(RUNTIME_BUNDLE_PATH) ? readFileSync(RUNTIME_BUNDLE_PATH, 'utf8') : ''),
  getConfig: () => store.getConfig(),
  sidecarOrigin: serverInfo?.origin || '',
  sidecarToken: serverInfo?.token || '',
  port: store.getConfig().debugPort || DEFAULT_DEBUG_PORT,
});

if (cmd === 'status') {
  const status = await cdp.inspectStatus();
  console.log(
    JSON.stringify(
      {
        plugin: 'agy-liquid-glass-input',
        version: PLUGIN_VERSION,
        dataDir,
        enabled: store.getConfig().enabled,
        activePresetId: store.getConfig().activePresetId,
        sidecar: serverInfo ? { origin: serverInfo.origin, pid: serverInfo.pid } : null,
        cdp: status,
      },
      null,
      2,
    ),
  );
} else if (cmd === 'attach') {
  const res = await cdp.attachAll({ forceReload: true });
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'detach') {
  const res = await cdp.detachAll();
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'preset') {
  if (!arg) {
    console.error('Usage: node host/cli.mjs preset <preset-id>');
    console.error('Available:', store.listPresets().map((p) => p.id).join(', '));
    process.exit(1);
  }
  const cfg = store.applyPreset(arg);
  await cdp.pushConfig(cfg).catch(() => {});
  console.log(`Applied preset: ${cfg.activePresetId}`);
} else if (cmd === 'reset') {
  const cfg = store.resetDefaults();
  await cdp.pushConfig(cfg).catch(() => {});
  console.log('Reset Liquid Glass UI settings to defaults.');
} else if (cmd === 'doctor') {
  const installedDir = join(homedir(), '.gemini', 'config', 'plugins', PLUGIN_ID);
  const status = await cdp.inspectStatus();
  const activePort = readDevToolsActivePort();
  const report = {
    plugin: PLUGIN_ID,
    version: PLUGIN_VERSION,
    platform: process.platform,
    nodeVersion: process.versions.node,
    runtimeBundleExists: existsSync(RUNTIME_BUNDLE_PATH),
    installedPluginDir: installedDir,
    installedPluginExists: existsSync(join(installedDir, 'plugin.json')),
    disabledInHostConfig: isPluginDisabledInHostConfig(),
    dataDir,
    sidecarInfo: serverInfo ? { origin: serverInfo.origin, pid: serverInfo.pid, version: serverInfo.version } : null,
    devToolsActivePort: activePort,
    candidatePorts: cdp.resolveCandidatePorts(),
    cdp: status,
  };
  console.log(JSON.stringify(report, null, 2));
} else if (cmd === 'enable-autostart') {
  const port = Number(arg) || store.getConfig().debugPort || DEFAULT_DEBUG_PORT;
  const res = enableAutostart({ port });
  console.log(JSON.stringify(res, null, 2));
} else if (cmd === 'disable-autostart') {
  const res = disableAutostart();
  console.log(JSON.stringify(res, null, 2));
} else {
  console.error(`Unknown command: ${cmd}`);
  console.error('Available commands: status, doctor, attach, detach, preset <id>, reset, enable-autostart, disable-autostart');
  process.exit(1);
}
