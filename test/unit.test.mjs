// Unit tests for schema, presets, optical glass tokens, adaptive sizing, and manifests.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { installLocal, isPluginDisabledInHostConfig } from '../scripts/install-local.mjs';
import { uninstallLocal } from '../scripts/uninstall-local.mjs';

import { DEFAULT_CONFIG, mergeConfigPatch, sanitizeConfig } from '../src/shared/schema.mjs';
import {
  BUILTIN_PRESETS,
  applyPresetToConfig,
  createCustomPresetFromConfig,
  getAllPresets,
} from '../src/shared/presets.mjs';
import { computeGlassTokens, parseCssColor, relativeLuminance } from '../src/core/glass-tokens.mjs';
import { computeAdaptiveDimensions } from '../src/core/sizing-engine.mjs';
import { buildLiquidStretchTransform, stepSpring } from '../src/core/liquid-physics.mjs';
import { resolveClosestSlot } from '../src/core/native-liquid-lens.mjs';
import {
  SessionBridge,
  buildSessionLists,
  computeSwitcherAdaptiveLayout,
  parseConversationRowText,
} from '../src/core/session-manager.mjs';
import { EphemeralCdpBridge, filterAntigravityTargets } from '../sidecars/liquid_glass_studio/cdp-bridge.mjs';
import { computeComposerClearState, detectTextUnderComposer, hasComposerInputContent } from '../src/core/text-under-detector.mjs';
import { computeRunwayFrame } from '../src/ui/collapsible-toolbar.mjs';
import { buildHostLiquidGlassCss } from '../src/core/glass-styles.mjs';
import {
  installSettingsIdempotentDomGuard,
  stgIsActiveNavButton,
  stgIsActiveToggleButton,
  stgIsModalActuallyOpen,
} from '../src/ui/settings-glass.mjs';
import { computeBottomRunwayFrame } from '../src/ui/session-switcher.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

test('plugin.json and sidecar.json conform to Antigravity official schema', () => {
  const allowedPluginKeys = new Set([
    'name',
    'displayName',
    'description',
    'version',
    'logo',
    'author',
    'homepage',
    'repository',
    'suggestedPrompts',
    'disabled',
  ]);
  const pluginJson = JSON.parse(readFileSync(join(ROOT, 'plugin.json'), 'utf8'));
  for (const k of Object.keys(pluginJson)) {
    assert.ok(allowedPluginKeys.has(k), `Unexpected plugin.json key: ${k}`);
  }
  assert.equal(pluginJson.name, 'agy-liquid-glass-input');
  assert.equal(pluginJson.suggestedPrompts.length, 3);

  const sidecarJson = JSON.parse(
    readFileSync(join(ROOT, 'sidecars', 'liquid_glass_studio', 'sidecar.json'), 'utf8'),
  );
  assert.equal(sidecarJson.has_web_ui, true);
  assert.equal(sidecarJson.ui_config.views[0].entrypoint, 'SIDECAR_UI_ENTRYPOINT_AUX_PANE');
});

test('sanitizeConfig enforces bounds and min/max invariants', () => {
  const cfg = sanitizeConfig({
    material: { opacity: 999, blur: -10, saturation: 450, borderRadius: 80 },
    sizing: { minHeight: 150, maxHeight: 120, minWidth: 600, maxWidth: 500 },
    refraction: { highlightAngle: 999, lightingSpeed: -5 },
    performanceMode: 'invalid-mode',
  });

  assert.equal(cfg.material.opacity, 100);
  assert.equal(cfg.material.blur, 0);
  assert.equal(cfg.material.saturation, 200);
  assert.equal(cfg.material.borderRadius, 50);
  assert.ok(cfg.sizing.maxHeight >= cfg.sizing.minHeight + 24);
  assert.ok(cfg.sizing.maxWidth >= cfg.sizing.minWidth + 40);
  assert.equal(cfg.refraction.highlightAngle, 360);
  assert.equal(cfg.refraction.lightingSpeed, 0);
  assert.equal(cfg.performanceMode, 'quality');
});

test('all 6 required built-in presets exist and apply cleanly', () => {
  const expectedNames = [
    'Apple Light Glass',
    'Apple Dark Glass',
    'Crystal Clear',
    'Frosted Glass',
    'Ultra Liquid',
    'Minimal Glass',
  ];
  assert.equal(BUILTIN_PRESETS.length, 6);
  assert.deepEqual(
    BUILTIN_PRESETS.map((p) => p.name),
    expectedNames,
  );

  for (const preset of BUILTIN_PRESETS) {
    const next = applyPresetToConfig(DEFAULT_CONFIG, preset.id);
    assert.ok(next, `Preset ${preset.id} failed to apply`);
    assert.equal(next.activePresetId, preset.id);
    assert.equal(next.material.blur, preset.settings.material.blur);
    assert.equal(next.material.opacity, preset.settings.material.opacity);
  }
});

test('custom presets can be created without mutating built-ins', () => {
  const custom = createCustomPresetFromConfig(
    mergeConfigPatch(DEFAULT_CONFIG, { material: { blur: 33, opacity: 22 } }),
    { name: 'Aurora Mist' },
  );
  assert.equal(custom.builtin, false);
  assert.equal(custom.name, 'Aurora Mist');
  assert.equal(custom.settings.material.blur, 33);

  const cfg = mergeConfigPatch(DEFAULT_CONFIG, { customPresets: [custom] });
  assert.equal(getAllPresets(cfg).length, 7);

  assert.throws(() => {
    createCustomPresetFromConfig(DEFAULT_CONFIG, { id: 'ultra-liquid', name: 'Conflict' });
  }, /conflicts/i);
});

test('computeGlassTokens adapts to dark/light environments and performance modes', () => {
  const darkOut = computeGlassTokens(
    DEFAULT_CONFIG,
    { avgRgb: [16, 24, 48], detectedTheme: 'dark', luma: 0.02 },
    { supportsBackdrop: true, supportsSvgBackdrop: true, prefersReducedMotion: false },
  );
  assert.equal(darkOut.theme, 'dark');
  assert.ok(darkOut.refractScale > 0);
  assert.ok(darkOut.vars['--lgc-backdrop-filter'].includes('url(#agy-lgc-refract-filter)'));
  assert.ok(darkOut.vars['--lgc-backdrop-filter'].includes('blur(28px)'));
  assert.ok(darkOut.vars['--lgc-backdrop-filter'].includes('saturate(150%)'));
  assert.ok(darkOut.vars['--lgc-sb-radius']);
  assert.ok(darkOut.vars['--lgc-sb-active-row-bg']);

  const lightOut = computeGlassTokens(
    DEFAULT_CONFIG,
    { avgRgb: [240, 246, 255], detectedTheme: 'light', luma: 0.92 },
    { supportsBackdrop: true, supportsSvgBackdrop: true, prefersReducedMotion: false },
  );
  assert.equal(lightOut.theme, 'light');
  assert.notEqual(lightOut.vars['--lgc-text-color'], darkOut.vars['--lgc-text-color']);

  // Performance mode disables SVG refraction and caps blur
  const perfOut = computeGlassTokens(
    mergeConfigPatch(DEFAULT_CONFIG, { performanceMode: 'performance', material: { blur: 48 } }),
    { avgRgb: [20, 24, 34], detectedTheme: 'dark' },
    { supportsBackdrop: true, supportsSvgBackdrop: true },
  );
  assert.equal(perfOut.perf.tier, 'performance');
  assert.equal(perfOut.refractScale, 0);
  assert.equal(perfOut.vars['--lgc-blur'], '14px');

  // Browser without backdrop-filter degrades cleanly
  const degraded = computeGlassTokens(
    DEFAULT_CONFIG,
    { avgRgb: [20, 24, 34], detectedTheme: 'dark' },
    { supportsBackdrop: false, supportsSvgBackdrop: false },
  );
  assert.equal(degraded.vars['--lgc-backdrop-filter'], 'none');
  assert.equal(degraded.refractScale, 0);
});

test('parseCssColor and relativeLuminance work across rgb/rgba/hex', () => {
  assert.deepEqual(parseCssColor('rgba(255, 128, 0, 0.5)'), { r: 255, g: 128, b: 0, a: 0.5 });
  assert.deepEqual(parseCssColor('#0f172a'), { r: 15, g: 23, b: 42, a: 1 });
  assert.equal(parseCssColor('rgba(0, 0, 0, 0)'), null);
  assert.ok(relativeLuminance(255, 255, 255) > 0.99);
  assert.ok(relativeLuminance(0, 0, 0) < 0.01);
});

test('computeAdaptiveDimensions handles empty, multiline, scrollable overflow, and narrow screens', () => {
  const sizing = DEFAULT_CONFIG.sizing;

  const empty = computeAdaptiveDimensions({
    contentHeight: 0,
    isEmpty: true,
    chromeHeight: 32,
    containerWidth: 1100,
    viewportWidth: 1440,
    sizing,
  });
  assert.equal(empty.isMultiline, false);
  assert.equal(empty.isScrollable, false);
  assert.equal(empty.effectiveMaxWidth, 900);

  const multi = computeAdaptiveDimensions({
    contentHeight: 110,
    isEmpty: false,
    chromeHeight: 32,
    containerWidth: 1100,
    viewportWidth: 1440,
    sizing,
  });
  assert.equal(multi.isMultiline, true);
  assert.equal(multi.isScrollable, false);
  assert.ok(multi.editorHeight > empty.editorHeight);

  const overflow = computeAdaptiveDimensions({
    contentHeight: 420,
    isEmpty: false,
    chromeHeight: 32,
    containerWidth: 1100,
    viewportWidth: 1440,
    sizing,
  });
  assert.equal(overflow.isMultiline, true);
  assert.equal(overflow.isScrollable, true);
  assert.equal(overflow.composerHeight, sizing.maxHeight);

  // Narrow mobile / collapsed pane clamps width so composer never overflows chat column
  const narrow = computeAdaptiveDimensions({
    contentHeight: 24,
    isEmpty: false,
    chromeHeight: 32,
    containerWidth: 420,
    viewportWidth: 480,
    sizing,
  });
  assert.ok(narrow.effectiveMaxWidth <= 404);
  assert.ok(narrow.effectiveMaxWidth >= 320);
});

test('filterAntigravityTargets keeps real Antigravity window even when conversation title contains Liquid Glass', () => {
  const rawTargets = [
    { id: 'splash', type: 'page', title: 'data:text/html...', url: 'data:text/html,splash', webSocketDebuggerUrl: 'ws://127.0.0.1:9339/splash' },
    {
      id: 'main',
      type: 'page',
      title: 'Liquid Glass Chat Input Plugin - Outside of Project - Antigravity',
      url: 'https://127.0.0.1:31657/c/abc?project=outside-of-project',
      webSocketDebuggerUrl: 'ws://127.0.0.1:9339/main',
    },
    { id: 'sidecar-iframe', type: 'iframe', title: 'plugin://...', url: 'plugin://agy-liquid-glass-input--liquid_glass_studio-44346/', webSocketDebuggerUrl: 'ws://127.0.0.1:9339/iframe' },
    { id: 'own-workbench', type: 'page', title: 'Antigravity — Liquid Glass Workbench', url: 'http://127.0.0.1:44346/workbench', webSocketDebuggerUrl: 'ws://127.0.0.1:9339/wb' },
  ];

  const matched = filterAntigravityTargets(rawTargets, 'http://127.0.0.1:44346');
  assert.equal(matched.length, 1);
  assert.equal(matched[0].id, 'main');
});

test('liquid physics computes directional stretch, viscoelastic follow, and elastic spring rebound', () => {
  const rest = buildLiquidStretchTransform({ tx: 0, ty: 0, vx: 0, vy: 0 });
  assert.equal(rest.transform, 'none');
  assert.equal(rest.stretch, 0);

  const slow = buildLiquidStretchTransform({ tx: 8, ty: 0, vx: 220, vy: 0, maxStretch: 0.2, stretchGain: 0.00024 });
  const fast = buildLiquidStretchTransform({ tx: 16, ty: 10, vx: 2600, vy: 1200, maxStretch: 0.2, stretchGain: 0.00024 });
  assert.ok(fast.stretch > slow.stretch, `Faster drag must stretch more: ${fast.stretch} vs ${slow.stretch}`);
  assert.ok(fast.transform.includes('scale(') && fast.transform.includes('rotate('));

  // Underdamped spring pulled to +18 then released to 0 converges smoothly back toward 0
  let cur = 18;
  let vel = 80;
  for (let i = 0; i < 90; i++) {
    const next = stepSpring(cur, vel, 0, 235, 13.5, 1 / 60);
    cur = next.value;
    vel = next.velocity;
  }
  assert.ok(Math.abs(cur) < 0.05 && Math.abs(vel) < 0.5, `Spring failed to settle: cur=${cur}, vel=${vel}`);
});

test('smart composer text-underneath transparency obeys empty/text/input priority rules strictly', () => {
  // Rule 1: No text underneath -> stay normal
  assert.equal(computeComposerClearState({ enabled: true, hasInput: false, hasTextUnder: false }), false);
  // Rule 2: Empty input + text underneath -> ultra-transparent
  assert.equal(computeComposerClearState({ enabled: true, hasInput: false, hasTextUnder: true }), true);
  // Rule 3: ANY input text/symbol present -> ALWAYS stay normal even when text is underneath
  assert.equal(computeComposerClearState({ enabled: true, hasInput: true, hasTextUnder: true }), false);
  assert.equal(computeComposerClearState({ enabled: true, hasInput: true, hasTextUnder: false }), false);
  // Disabled toggle -> always stay normal
  assert.equal(computeComposerClearState({ enabled: false, hasInput: false, hasTextUnder: true }), false);

  // Input content checks across textarea, contenteditable, symbols, and IME composition
  assert.equal(hasComposerInputContent({ value: '' }), false);
  assert.equal(hasComposerInputContent({ value: '!' }), true);
  assert.equal(hasComposerInputContent({ value: ' ' }), true);
  assert.equal(hasComposerInputContent({ textContent: '\n', innerText: '\n' }), false);
  assert.equal(hasComposerInputContent({ textContent: '\u200B', innerText: '' }), false);
  assert.equal(hasComposerInputContent({ textContent: '？', innerText: '？' }), true);
  assert.equal(hasComposerInputContent({ textContent: '', innerText: '' }, true), true);
});

test('session manager parses conversation rows and builds favorite + recent + custom-ordered lists', () => {
  const parsed = parseConversationRowText('Liquid Glass Chat Input\nCtrl+1\n8m');
  assert.equal(parsed.title, 'Liquid Glass Chat Input');
  assert.equal(parsed.timeLabel, '8m');

  const rawSessions = [
    { id: 'c1', title: 'One', isSelected: false, isNativePinned: false },
    { id: 'c2', title: 'Two', isSelected: false, isNativePinned: false },
    { id: 'c3', title: 'Three', isSelected: true, isNativePinned: true },
    { id: 'c4', title: 'Four', isSelected: false, isNativePinned: false },
  ];
  const lists = buildSessionLists(rawSessions, {
    favoriteIds: ['c2'],
    customOrder: ['c2', 'c3', 'c4', 'c1'],
    maxRecentCount: 2,
    maxFavoriteCount: 5,
  });
  assert.equal(lists.activeSession.id, 'c3');
  assert.equal(lists.recent.length, 2);
  assert.ok(lists.recent.some((s) => s.id === 'c3'), 'Active session must remain visible in Top Recent bar');
  assert.deepEqual(
    lists.favorites.map((s) => s.id),
    ['c2', 'c3'],
  );
  assert.deepEqual(
    lists.bottom.map((s) => s.id),
    ['c2', 'c3', 'c4', 'c1'],
  );

  // Native liquid lens closest-slot magnetic resolver (vertical sidebar & horizontal menubar)
  const vSlots = [
    { id: 'r0', centerY: 20, centerX: 100 },
    { id: 'r1', centerY: 56, centerX: 100 },
    { id: 'r2', centerY: 92, centerX: 100 },
  ];
  assert.equal(resolveClosestSlot(vSlots, 'vertical', 61).slot.id, 'r1');
  const hSlots = [
    { id: 'm0', centerX: 40, centerY: 14 },
    { id: 'm1', centerX: 118, centerY: 14 },
    { id: 'm2', centerX: 180, centerY: 14 },
  ];
  assert.equal(resolveClosestSlot(hSlots, 'horizontal', 168).slot.id, 'm2');

  // Bottom capsule adaptive sizing matches composer width & compresses cleanly on narrow screens
  const wide = computeSwitcherAdaptiveLayout({
    containerWidth: 1400,
    viewportWidth: 1600,
    composerWidth: 820,
    itemCount: 7,
    hasModeButton: true,
    swConfig: { adaptiveSizing: true, matchComposerWidth: true, capsuleWidth: 148, capsuleHeight: 32, capsuleGap: 8 },
  });
  assert.equal(wide.barMaxWidth, 820);
  assert.ok(wide.capsuleWidth < 148 && wide.capsuleWidth >= 94, `Expected fluid width compression, got ${wide.capsuleWidth}`);
  assert.equal(wide.compact, false);

  const narrow = computeSwitcherAdaptiveLayout({
    containerWidth: 460,
    viewportWidth: 520,
    composerWidth: 440,
    itemCount: 7,
    hasModeButton: true,
    swConfig: { adaptiveSizing: true, matchComposerWidth: true, capsuleWidth: 148, capsuleHeight: 32, capsuleGap: 8 },
  });
  assert.equal(narrow.compact, true);
  assert.equal(narrow.hideTimeBadges, true);
  assert.equal(narrow.hideModeLabel, true);
  assert.ok(narrow.barMaxWidth <= 444);
  assert.ok(narrow.capsuleHeight < 32);
});

test('3-tier unified glass material system outputs distinct opacity/blur per tier and honors reduced-motion animation rules', () => {
  const res = computeGlassTokens(DEFAULT_CONFIG, { detectedTheme: 'dark' }, { supportsBackdrop: true, supportsSvgBackdrop: true });

  // All 10 unified CSS parameter variables exist
  for (const key of [
    '--lgc-param-opacity',
    '--lgc-param-blur',
    '--lgc-param-refraction',
    '--lgc-param-edge-highlight',
    '--lgc-param-border-opacity',
    '--lgc-param-inner-light',
    '--lgc-param-shadow',
    '--lgc-param-ambient-light',
    '--lgc-param-saturation',
    '--lgc-param-radius',
  ]) {
    assert.ok(res.vars[key], `Missing unified parameter CSS var: ${key}`);
  }

  // Strictly distinct opacity & blur across Tier 1, Tier 2, Tier 3 (Tier 3 lightest & most transparent)
  const { tier1, tier2, tier3 } = res.tiers;
  assert.notEqual(tier1.opacity, tier2.opacity);
  assert.notEqual(tier2.opacity, tier3.opacity);
  assert.notEqual(tier1.opacity, tier3.opacity);
  assert.ok(tier3.opacity < tier1.opacity && tier3.opacity <= 0.12, `Tier 3 should be subtly transparent: ${tier3.opacity}`);
  assert.ok(tier1.blur > tier2.blur && tier2.blur > tier3.blur, `Expected blur hierarchy T1>T2>T3: ${tier1.blur}, ${tier2.blur}, ${tier3.blur}`);

  // Animation durations stay within design language windows (160-300ms micro, 250-400ms panel)
  const microMs = parseInt(res.vars['--lgc-anim-micro'], 10);
  const panelMs = parseInt(res.vars['--lgc-anim-panel'], 10);
  assert.ok(microMs >= 160 && microMs <= 300, `Micro animation out of 160-300ms: ${microMs}`);
  assert.ok(panelMs >= 250 && panelMs <= 400, `Panel animation out of 250-400ms: ${panelMs}`);

  // Reduced motion collapses durations to 0ms and disables press scale
  const reduced = computeGlassTokens({ ...DEFAULT_CONFIG, reducedMotion: 'on' }, { detectedTheme: 'dark' });
  assert.equal(reduced.vars['--lgc-anim-micro'], '0ms');
  assert.equal(reduced.vars['--lgc-anim-panel'], '0ms');
  assert.equal(reduced.vars['--lgc-press-scale'], '1');
});

test('collapsible toolbar runway kinematics enforce 300ms glass lead, identical linear velocity, and zero overrun', () => {
  const params = { travelMs: 400, delayMs: 300, distancePx: 500, collapsedWidthPx: 36 };
  const f0 = computeRunwayFrame({ ...params, tMs: 0 });
  const f150 = computeRunwayFrame({ ...params, tMs: 150 });
  const f300 = computeRunwayFrame({ ...params, tMs: 300 });
  const f350 = computeRunwayFrame({ ...params, tMs: 350 });
  const f400 = computeRunwayFrame({ ...params, tMs: 400 });
  const f700 = computeRunwayFrame({ ...params, tMs: 700 });

  // T = 0ms: collapsed
  assert.equal(f0.glassProgress, 0);
  assert.equal(f0.itemsProgress, 0);
  assert.equal(f0.runwayWidthPx, 36);
  assert.equal(f0.itemsTranslateXPx, 500);

  // T = 150ms & T = 300ms: glass leads while items stay concealed until T = 300ms
  assert.ok(Math.abs(f150.glassOpenPx - 187.5) < 0.01);
  assert.equal(f150.itemsOpenPx, 0);
  assert.ok(Math.abs(f300.glassOpenPx - 375) < 0.01);
  assert.equal(f300.itemsOpenPx, 0);

  // T = 350ms -> 400ms: BOTH glass and items move at IDENTICAL linear velocity (1.25 px/ms)
  const vGlass = (f400.glassOpenPx - f350.glassOpenPx) / 50;
  const vItems = (f400.itemsOpenPx - f350.itemsOpenPx) / 50;
  assert.ok(Math.abs(vGlass - 1.25) < 0.001, `Unexpected glass velocity: ${vGlass}`);
  assert.ok(Math.abs(vItems - vGlass) < 0.001, `Velocity mismatch: glass=${vGlass} vs items=${vItems}`);

  // Throughout entire timeline (expand & collapse reverse), glassOpenPx >= itemsOpenPx (items never leave glass)
  for (let t = 0; t <= 700; t += 25) {
    const f = computeRunwayFrame({ ...params, tMs: t });
    assert.ok(f.glassOpenPx >= f.itemsOpenPx - 1e-6, `Items overtook glass at t=${t}ms`);
  }

  // T = 700ms: fully expanded
  assert.equal(f700.glassProgress, 1);
  assert.equal(f700.itemsProgress, 1);
  assert.equal(f700.runwayWidthPx, 536);
  assert.equal(f700.itemsTranslateXPx, 0);

  // Config sanitization defaults to collapsed with 300ms lag
  const clean = sanitizeConfig({ collapsibleToolbar: { runwayDelayMs: 9999 } });
  assert.equal(clean.collapsibleToolbar.enabled, true);
  assert.equal(clean.collapsibleToolbar.defaultExpanded, false);
  assert.equal(clean.collapsibleToolbar.expanded, false);
  assert.equal(clean.collapsibleToolbar.runwayDelayMs, 600);
});

test('settings Liquid Glass helpers and 3-tier stylesheet selectors emit cleanly', () => {
  const mkBtn = (cls = [], attrs = {}) => ({
    classList: { contains: (c) => cls.includes(c) },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    hasAttribute: (k) => k in attrs,
  });

  assert.equal(stgIsActiveNavButton(mkBtn(['bg-sidebar-secondary'])), true);
  assert.equal(stgIsActiveNavButton(mkBtn([], { 'aria-current': 'page' })), true);
  assert.equal(stgIsActiveNavButton(mkBtn(['hover:bg-sidebar-secondary'])), false);

  assert.equal(stgIsActiveToggleButton(mkBtn([], { 'aria-pressed': 'true' })), true);
  assert.equal(stgIsActiveToggleButton(mkBtn([], { 'data-pressed': '' })), true);
  assert.equal(stgIsActiveToggleButton(mkBtn([], { 'aria-pressed': 'false' })), false);

  // Base-UI persistent hidden Settings dialog (`data-closed` / `pointer-events: none`) must be treated as closed
  const mkDlg = (attrs, cs) => ({
    isConnected: true,
    hasAttribute: (k) => k in attrs,
    getBoundingClientRect: () => ({ width: 900, height: 700 }),
    _cs: cs,
  });
  const mockWin = { getComputedStyle: (el) => el._cs };
  assert.equal(stgIsModalActuallyOpen(mkDlg({ 'data-closed': '' }, { display: 'flex', visibility: 'visible', pointerEvents: 'none', opacity: '0' }), mockWin), false);
  assert.equal(stgIsModalActuallyOpen(mkDlg({}, { display: 'flex', visibility: 'visible', pointerEvents: 'none', opacity: '1' }), mockWin), false);
  assert.equal(stgIsModalActuallyOpen(mkDlg({ 'data-open': '' }, { display: 'flex', visibility: 'visible', pointerEvents: 'auto', opacity: '0' }), mockWin), true);
  assert.equal(stgIsModalActuallyOpen(mkDlg({}, { display: 'flex', visibility: 'visible', pointerEvents: 'auto', opacity: '1' }), mockWin), true);

  const css = buildHostLiquidGlassCss();
  assert.ok(css.includes('.settings-modal-container'), 'Missing Settings modal Tier-1 glass rules');
  assert.ok(css.includes('[data-testid="settings-sidebar"]'), 'Missing Settings sidebar Tier-2 glass rules');
  assert.ok(css.includes('.agy-lgc-seg-pill'), 'Missing segmented control sliding glass pill CSS');
  assert.ok(css.includes('agy-lgc-settings-pane-in'), 'Missing Settings tab-switch entrance animation');
  assert.ok(css.includes('[data-agy-lgc-settings-open="1"]'), 'Missing Settings z-index harmony rule');
  assert.ok(css.includes('[data-agy-lgc-settings-sb-wrap="1"]'), 'Missing Settings sidebar transparent wrapper rule');
  // Performance guard: zero :has() selectors in global stylesheet to avoid Blink full-tree invalidation storms
  assert.equal((css.match(/:has\(/g) || []).length, 0, 'Global host CSS must not contain expensive :has() selectors');

  // Bottom bar runway retraction kinematics (right-to-left retract / left-to-right expand)
  const rFull = computeBottomRunwayFrame({ tMs: 410, travelMs: 280, delayMs: 130, fullWidthPx: 560 });
  const rLead = computeBottomRunwayFrame({ tMs: 340, travelMs: 280, delayMs: 130, fullWidthPx: 560 });
  const rMid = computeBottomRunwayFrame({ tMs: 180, travelMs: 280, delayMs: 130, fullWidthPx: 560 });
  const rZero = computeBottomRunwayFrame({ tMs: 0, travelMs: 280, delayMs: 130, fullWidthPx: 560 });
  assert.equal(rFull.glassProgress, 1);
  assert.equal(rFull.itemsProgress, 1);
  assert.equal(rFull.glassWidthPx, 560);
  // Retracting: items start moving left first while glass track holds full width
  assert.equal(rLead.glassProgress, 1);
  assert.ok(rLead.itemsProgress < 1 && rLead.itemsTranslateXPx < 0);
  // Mid-flight: glass width strictly leads items (glassProgress >= itemsProgress), linear velocity matches
  assert.ok(rMid.glassProgress > rMid.itemsProgress && rMid.glassWidthPx > 0 && rMid.glassWidthPx < 560);
  // Fully retracted: vanished cleanly at 0 width & 0 opacity
  assert.equal(rZero.glassWidthPx, 0);
  assert.equal(rZero.trayOpacity, 0);
});

test('detectTextUnderComposer scans bottom-to-top on long chats and recovers from disconnected contentRoot', () => {
  const mkRect = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height });
  const composerEl = {
    nodeType: 1,
    isConnected: true,
    contains: () => false,
    getBoundingClientRect: () => mkRect(500, 800, 900, 100),
    closest: () => null,
  };

  // Build 3,000 off-screen top messages + 1 bottom message directly behind the composer
  const topNodes = Array.from({ length: 3000 }, (_, i) => ({
    nodeType: 1,
    tagName: 'DIV',
    isConnected: true,
    contains: () => false,
    matches: () => false,
    getBoundingClientRect: () => mkRect(520, -4000 + i, 800, 20),
    childNodes: [],
  }));
  const bottomParent = {
    nodeType: 1,
    tagName: 'P',
    isConnected: true,
    contains: () => false,
    matches: () => false,
    getBoundingClientRect: () => mkRect(520, 830, 600, 24),
    childNodes: [],
  };
  const bottomText = { nodeType: 3, nodeValue: 'Visible text behind composer', parentElement: bottomParent };
  bottomParent.childNodes = [bottomText];

  const liveViewport = {
    nodeType: 1,
    tagName: 'DIV',
    isConnected: true,
    contains: () => false,
    matches: () => false,
    getBoundingClientRect: () => mkRect(250, 60, 1450, 950),
    childNodes: [...topNodes, bottomParent],
  };

  const mockDoc = {
    defaultView: { getComputedStyle: () => ({ visibility: 'visible', opacity: '1' }) },
    querySelector: (sel) => (sel.includes('autoscroll-viewport') ? liveViewport : null),
    createRange: () => {
      let cur = null;
      return {
        selectNodeContents: (n) => { cur = n; },
        getClientRects: () => (cur === bottomText ? [mkRect(520, 830, 220, 20)] : []),
      };
    },
    body: liveViewport,
  };

  // Even when a stale/disconnected contentRoot is passed (e.g. after switching chats), must auto-recover & find bottom text!
  const staleRoot = { nodeType: 1, isConnected: false, childNodes: [] };
  assert.equal(detectTextUnderComposer(composerEl, mockDoc, staleRoot), true);
  assert.equal(detectTextUnderComposer(composerEl, mockDoc, liveViewport), true);
});

test('installSettingsIdempotentDomGuard suppresses redundant attribute and classList mutations', () => {
  const attrs = new Map([['data-active', 'false'], ['class', 'nav-btn']]);
  const tokens = new Set(['nav-btn']);
  let setAttrCount = 0;
  let remAttrCount = 0;
  let clsAddCount = 0;
  let clsRemCount = 0;

  const mockEl = {
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    hasAttribute: (k) => attrs.has(k),
    setAttribute(k, v) {
      setAttrCount++;
      attrs.set(k, String(v));
    },
    removeAttribute(k) {
      remAttrCount++;
      attrs.delete(k);
    },
    classList: {
      contains: (t) => tokens.has(t),
      add(...ts) {
        clsAddCount++;
        ts.forEach((t) => tokens.add(t));
      },
      remove(...ts) {
        clsRemCount++;
        ts.forEach((t) => tokens.delete(t));
      },
      toggle(t, force) {
        const want = force !== undefined ? Boolean(force) : !tokens.has(t);
        if (want) tokens.add(t);
        else tokens.delete(t);
        return want;
      },
    },
  };

  installSettingsIdempotentDomGuard(mockEl);

  // Unchanged writes must be short-circuited
  mockEl.setAttribute('data-active', 'false');
  mockEl.removeAttribute('non-existent');
  mockEl.classList.add('nav-btn');
  mockEl.classList.remove('active', 'selected');
  assert.equal(setAttrCount, 0);
  assert.equal(remAttrCount, 0);
  assert.equal(clsAddCount, 0);
  assert.equal(clsRemCount, 0);

  // Genuine state changes must pass through cleanly
  mockEl.setAttribute('data-active', 'true');
  mockEl.classList.add('active');
  mockEl.classList.remove('active');
  mockEl.removeAttribute('data-active');
  assert.equal(setAttrCount, 1);
  assert.equal(clsAddCount, 1);
  assert.equal(clsRemCount, 1);
  assert.equal(remAttrCount, 1);
});

test('globalSurfaces config, global Liquid Glass CSS selectors, and multi-port CDP resolution', () => {
  const defCfg = sanitizeConfig({});
  assert.equal(defCfg.globalSurfaces.ambientBackdrop, true);
  assert.equal(defCfg.globalSurfaces.conversationStream, true);
  assert.equal(defCfg.globalSurfaces.modalsAndPopovers, true);
  assert.equal(defCfg.globalSurfaces.workbenchPanes, true);
  assert.equal(defCfg.globalSurfaces.secondaryPages, true);
  assert.equal(defCfg.globalSurfaces.microAnimations, true);

  const patched = mergeConfigPatch(defCfg, { globalSurfaces: { secondaryPages: false } });
  assert.equal(patched.globalSurfaces.secondaryPages, false);
  assert.equal(patched.globalSurfaces.conversationStream, true);

  const css = buildHostLiquidGlassCss();
  assert.ok(css.includes('[data-testid="user-message-bubble"]'), 'Missing user message bubble glass rules');
  assert.ok(css.includes('[data-testid="fastpick"]'), 'Missing FastPick command palette glass rules');
  assert.ok(css.includes('[data-testid="toast-notification"]'), 'Missing toast notification glass rules');
  assert.ok(css.includes('[data-testid="customization-card"]'), 'Missing marketplace customization card glass rules');
  assert.ok(css.includes('agy-lgc-popover-bloom'), 'Missing popover bloom animation');
  assert.equal((css.match(/:has\(/g) || []).length, 0, 'Global CSS must contain zero :has() selectors');
  // Performance guard: zero universal '*' selectors in global stylesheet (avoids Blink universal-bucket RecalcStyle storms on conversation switches)
  const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const selectorHeaders = cssNoComments.replace(/\{[^{}]*\}/g, '\n');
  assert.equal(
    /(^|[\s,+~>(])\*($|[\s,+~:.[>])/m.test(selectorHeaders),
    false,
    'Global host CSS must contain zero universal * selectors',
  );

  // Zero-reflow SessionBridge check: scanSessions() must parse rows via textContent without touching innerText
  let innerTextReads = 0;
  const mkRow = (id, title, time, selected) => ({
    nodeType: 1,
    tagName: 'DIV',
    get innerText() {
      innerTextReads++;
      throw new Error('innerText must not be read during scanSessions()');
    },
    textContent: `${title} ${time}`,
    childNodes: [
      { nodeType: 1, tagName: 'SPAN', childNodes: [{ nodeType: 3, nodeValue: title }] },
      { nodeType: 1, tagName: 'SPAN', childNodes: [{ nodeType: 3, nodeValue: time }] },
    ],
    classList: { contains: () => false },
    getAttribute: (k) =>
      ({ 'data-testid': 'conversation-row-sidebar', 'data-cascade-id': id, 'data-selected': selected ? 'true' : 'false' })[k] ?? null,
    hasAttribute: () => false,
    querySelector: () => null,
    closest: () => null,
  });
  const mockDoc = {
    querySelector: (sel) =>
      sel.includes('conversation-list-sidebar')
        ? { querySelectorAll: () => [mkRow('conv-a', '会话 A', '2m', true), mkRow('conv-b', '会话 B', '5m', false)] }
        : null,
  };
  const bridge = new SessionBridge({ doc: mockDoc, win: { location: { pathname: '/c/conv-a' } } });
  const scanned = bridge.scanSessions();
  assert.equal(innerTextReads, 0, 'SessionBridge.scanSessions() must not trigger innerText layout flush');
  assert.equal(scanned.length, 2);
  assert.equal(scanned[0].title, '会话 A');
  assert.equal(scanned[0].timeLabel, '2m');
  assert.equal(scanned[1].title, '会话 B');

  let liveDebugPort = 9339;
  const cdp = new EphemeralCdpBridge({
    getRuntimeBundle: () => '',
    getConfig: () => ({ ...defCfg, debugPort: liveDebugPort }),
    port: 9339,
  });
  const ports = cdp.resolveCandidatePorts();
  assert.ok(ports.includes(9339), 'Candidate ports must include configured port 9339');
  assert.ok(ports.includes(9222), 'Candidate ports must include fallback port 9222');
  // Dynamic debugPort update must immediately reflect in candidate ports
  liveDebugPort = 9444;
  assert.ok(cdp.resolveCandidatePorts().includes(9444), 'Candidate ports must pick up updated debugPort dynamically');
});

test('fresh-machine sandbox one-click installLocal & uninstallLocal round-trip + disabled-config detection', () => {
  const tmpRoot = mkdtempSync(join(tmpdir(), 'agy-lgc-deploy-test-'));
  const fakePluginDir = join(tmpRoot, 'plugins', 'agy-liquid-glass-input');
  const fakeDataDir = join(tmpRoot, 'sidecar_data');
  const fakeHostCfg = join(tmpRoot, 'config.json');
  try {
    const inst = installLocal({ targetDir: fakePluginDir, skipBuild: true });
    assert.equal(inst.targetDir, fakePluginDir);
    assert.ok(existsSync(join(fakePluginDir, 'plugin.json')), 'Installed plugin must contain plugin.json');
    assert.ok(existsSync(join(fakePluginDir, 'dist', 'host-runtime.js')), 'Installed plugin must contain dist/host-runtime.js');
    assert.ok(existsSync(join(fakePluginDir, 'scripts', 'autostart.mjs')), 'Installed plugin must contain scripts/autostart.mjs');
    assert.ok(existsSync(join(fakePluginDir, 'sidecars', 'liquid_glass_studio', 'index.html')), 'Installed plugin must contain Studio HTML');

    writeFileSync(fakeHostCfg, JSON.stringify({ plugins: { 'agy-liquid-glass-input': { enabled: false } } }), 'utf8');
    assert.equal(isPluginDisabledInHostConfig(fakeHostCfg), true);
    writeFileSync(fakeHostCfg, JSON.stringify({ plugins: { 'agy-liquid-glass-input': { enabled: true } } }), 'utf8');
    assert.equal(isPluginDisabledInHostConfig(fakeHostCfg), false);

    // Simulate user data created by sidecar, then clean uninstall with --purge-data
    writeFileSync(join(tmpRoot, 'dummy.txt'), 'ok', 'utf8');
    const uninst = uninstallLocal({ targetDir: fakePluginDir, dataDir: fakeDataDir, purgeData: true });
    assert.equal(uninst.removedPlugin, true);
    assert.equal(existsSync(fakePluginDir), false, 'Plugin directory must be completely removed after uninstall');
  } finally {
    rmSync(tmpRoot, { recursive: true, force: true });
  }
});
