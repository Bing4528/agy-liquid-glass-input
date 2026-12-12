#!/usr/bin/env node
// Zero-dependency deterministic ES module bundler for agy-liquid-glass-input.
// Produces:
//   1. dist/host-runtime.js                   (Antigravity CDP & workbench IIFE bundle)
//   2. dist/liquid-glass-chat-input.user.js   (Universal browser userscript fallback)
//   3. sidecars/liquid_glass_studio/index.html (Self-contained Antigravity Sidecar Studio UI)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLUGIN_NAME, PLUGIN_VERSION } from '../src/shared/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

/**
 * Resolve local ESM module dependency graph in topological order and concatenate
 * into a single deterministic IIFE with zero third-party build dependencies.
 */
function bundleEsmGraph(entryPath, exportGlobalExpr = '') {
  const visited = new Set();
  const ordered = [];

  function walk(absPath) {
    const norm = resolve(absPath);
    if (visited.has(norm)) return;
    visited.add(norm);

    const src = readFileSync(norm, 'utf8').replace(/\r\n/g, '\n');
    const dir = dirname(norm);

    // Match static relative imports: import ... from './foo.mjs';
    const importRe = /^import\s+[\s\S]*?\s+from\s+['"](\.[^'"]+)['"];?\s*$/gm;
    let m;
    while ((m = importRe.exec(src)) !== null) {
      walk(resolve(dir, m[1]));
    }

    // Strip import statements and leading export keywords cleanly
    let transformed = src
      .replace(/^import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?\s*$/gm, '')
      .replace(/^export\s+default\s+/gm, '')
      .replace(/^export\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)/gm, '')
      .replace(/^export\s*\{[^}]*\};?\s*$/gm, '')
      .trim();

    ordered.push({ file: norm.slice(ROOT.length + 1).replace(/\\/g, '/'), code: transformed });
  }

  walk(entryPath);

  const chunks = ordered.map((item) => `// --- module: ${item.file} ---\n${item.code}`);
  return [
    `// Built by scripts/build.mjs — ${PLUGIN_NAME} v${PLUGIN_VERSION}`,
    '(function () {',
    '  "use strict";',
    chunks.join('\n\n'),
    exportGlobalExpr ? `\n  ${exportGlobalExpr}` : '',
    '})();',
    '',
  ].join('\n');
}

export function buildAll() {
  mkdirSync(join(ROOT, 'dist'), { recursive: true });
  mkdirSync(join(ROOT, 'sidecars', 'liquid_glass_studio'), { recursive: true });

  // 1. Host Runtime Bundle (IIFE exposing window.__agyLiquidGlassBoot)
  const hostRuntimeJs = bundleEsmGraph(
    join(ROOT, 'src', 'host', 'runtime-entry.mjs'),
    'window.__agyLiquidGlassBoot = bootLiquidGlassRuntime;',
  );
  const hostRuntimeOut = join(ROOT, 'dist', 'host-runtime.js');
  writeFileSync(hostRuntimeOut, hostRuntimeJs, 'utf8');

  // 2. Universal Browser Userscript (Tampermonkey / Violentmonkey / DevTools)
  const userscriptHeader = [
    '// ==UserScript==',
    `// @name         ${PLUGIN_NAME} (Antigravity)`,
    '// @namespace    https://antigravity.google/plugins/agy-liquid-glass-input',
    `// @version      ${PLUGIN_VERSION}`,
    '// @description  Apple Liquid Glass chat input upgrade with real environment dynamic refraction, adaptive sizing, floating control center, and 6 presets.',
    '// @match        *://antigravity.google/*',
    '// @match        *://localhost:*/*',
    '// @match        *://127.0.0.1:*/*',
    '// @grant        none',
    '// @run-at       document-idle',
    '// ==/UserScript==',
    '',
  ].join('\n');
  const userscriptOut = join(ROOT, 'dist', 'liquid-glass-chat-input.user.js');
  writeFileSync(
    userscriptOut,
    `${userscriptHeader}${hostRuntimeJs}\nif (typeof window.__agyLiquidGlassBoot === 'function') { window.__agyLiquidGlassBoot({}); }\n`,
    'utf8',
  );

  // 3. Self-contained Sidecar Studio HTML
  const studioCss = readFileSync(join(ROOT, 'src', 'studio', 'studio.css'), 'utf8').replace(/\r\n/g, '\n');
  const studioJs = bundleEsmGraph(join(ROOT, 'src', 'studio', 'studio.mjs'));
  const templateHtml = readFileSync(join(ROOT, 'src', 'studio', 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const studioHtml = templateHtml
    .replace('/*__STUDIO_CSS__*/', () => studioCss)
    .replace('/*__STUDIO_JS__*/', () => studioJs.replace(/<\/script>/gi, '<\\/script>'));

  const studioOut = join(ROOT, 'sidecars', 'liquid_glass_studio', 'index.html');
  writeFileSync(studioOut, studioHtml, 'utf8');

  return {
    hostRuntimeBytes: Buffer.byteLength(hostRuntimeJs, 'utf8'),
    userscriptBytes: Buffer.byteLength(userscriptHeader + hostRuntimeJs, 'utf8'),
    studioHtmlBytes: Buffer.byteLength(studioHtml, 'utf8'),
    outputs: [hostRuntimeOut, userscriptOut, studioOut],
  };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const res = buildAll();
  console.log('[build] Built Liquid Glass UI artifacts:');
  console.log(`  - dist/host-runtime.js (${res.hostRuntimeBytes} bytes)`);
  console.log(`  - dist/liquid-glass-chat-input.user.js (${res.userscriptBytes} bytes)`);
  console.log(`  - sidecars/liquid_glass_studio/index.html (${res.studioHtmlBytes} bytes)`);
}
