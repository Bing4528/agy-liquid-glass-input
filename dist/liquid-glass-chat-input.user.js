// ==UserScript==
// @name         Liquid Glass UI (Antigravity)
// @namespace    https://antigravity.google/plugins/agy-liquid-glass-input
// @version      2.0.0
// @description  Apple Liquid Glass chat input upgrade with real environment dynamic refraction, adaptive sizing, floating control center, and 6 presets.
// @match        *://antigravity.google/*
// @match        *://localhost:*/*
// @match        *://127.0.0.1:*/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
// Built by scripts/build.mjs — Liquid Glass UI v2.0.0
(function () {
  "use strict";
// --- module: src/shared/schema.mjs ---
// Single-source-of-truth configuration schema, constants, and sanitizer
// for agy-liquid-glass-input (zero external dependencies, browser & Node compatible).

const PLUGIN_ID = 'agy-liquid-glass-input';
const PLUGIN_NAME = 'Liquid Glass UI';
const PLUGIN_VERSION = '2.0.0';
const SIDECAR_ID = 'liquid_glass_studio';
const SIDECAR_URI = `sidecar://${PLUGIN_ID}/${SIDECAR_ID}/`;
const DEFAULT_DEBUG_PORT = 9339;
const SCHEMA_VERSION = 1;

const DOM_IDS = Object.freeze({
  styleTag: 'agy-lgc-style',
  svgHost: 'agy-lgc-svg-filters',
  refractFilter: 'agy-lgc-refract-filter',
  controlCenterHost: 'agy-lgc-fcc-host',
  sessionTopHost: 'agy-lgc-session-top-host',
  sessionBottomHost: 'agy-lgc-session-bottom-host',
  globalKey: '__agyLiquidGlassComposer',
  attrActive: 'data-agy-lgc-active',
  attrTheme: 'data-agy-lgc-theme',
  attrPerf: 'data-agy-lgc-perf',
  attrComposer: 'data-agy-lgc-composer',
  attrEditor: 'data-agy-lgc-editor',
  attrFooter: 'data-agy-lgc-footer',
  attrSendBtn: 'data-agy-lgc-send',
  attrAttachBtn: 'data-agy-lgc-attach',
  attrMultiline: 'data-agy-lgc-multiline',
  attrFocused: 'data-agy-lgc-focused',
  attrSending: 'data-agy-lgc-sending',
  attrScrollable: 'data-agy-lgc-scrollable',
  attrTextUnder: 'data-agy-lgc-text-under',
  attrSidebarSplit: 'data-agy-lgc-sidebar-split',
  attrSidebarShell: 'data-agy-lgc-sidebar-shell',
  attrSidebarPanel: 'data-agy-lgc-sidebar',
  attrSidebarNav: 'data-agy-lgc-sidebar-nav',
  attrSidebarList: 'data-agy-lgc-sidebar-list',
  attrSidebarFloating: 'data-agy-lgc-sidebar-floating',
  attrSidebarRows: 'data-agy-lgc-sidebar-rows',
  attrSidebarLens: 'data-agy-lgc-sidebar-lens',
  attrMenubarLens: 'data-agy-lgc-menubar-lens',
  attrSwitcherTop: 'data-agy-lgc-switcher-top',
  attrSwitcherBottom: 'data-agy-lgc-switcher-bottom',
  attrGlobalAmbient: 'data-agy-lgc-ambient',
  attrGlobalConv: 'data-agy-lgc-conv',
  attrGlobalModals: 'data-agy-lgc-modals',
  attrGlobalPanes: 'data-agy-lgc-panes',
  attrGlobalPages: 'data-agy-lgc-pages',
});

const PERFORMANCE_MODES = Object.freeze(['quality', 'balanced', 'performance']);
const THEME_MODES = Object.freeze(['auto', 'light', 'dark']);
const REDUCED_MOTION_MODES = Object.freeze(['auto', 'on', 'off']);
const DOCK_CORNERS = Object.freeze(['bottom-right', 'bottom-left', 'top-right', 'top-left']);

const PARAM_BOUNDS = Object.freeze({
  // Glass material
  opacity: [0, 100],
  blur: [0, 50],
  refractionStrength: [0, 100],
  saturation: [0, 200],
  innerBrightness: [0, 100],
  edgeHighlight: [0, 100],
  borderOpacity: [0, 100],
  shadowIntensity: [0, 100],
  borderRadius: [0, 50],
  // Dynamic refraction & lighting
  envColorInfluence: [0, 100],
  ambientLight: [0, 100],
  highlightAngle: [0, 360],
  highlightPosition: [0, 100],
  edgeRefraction: [0, 100],
  lightingSpeed: [0, 200],
  // Adaptive sizing
  minHeight: [40, 160],
  maxHeight: [100, 480],
  minWidth: [240, 720],
  maxWidth: [420, 1400],
  paddingX: [8, 40],
  paddingY: [6, 32],
  fontSize: [12, 24],
  sendButtonSize: [26, 52],
  bottomOffset: [0, 64],
  // Animations
  animationSpeed: [20, 200],
  animationIntensity: [0, 100],
  // Left Sidebar
  sidebarRadius: [0, 40],
  sidebarOpacityScale: [40, 160],
  dragStretchIntensity: [0, 200],
  dragRefractionBoost: [0, 200],
  // Liquid Glass Session Switcher
  swCapsuleWidth: [88, 240],
  swCapsuleHeight: [24, 48],
  swCapsuleGap: [2, 20],
  swOpacity: [5, 90],
  swBlur: [0, 50],
  swRefraction: [0, 100],
  swStretch: [0, 200],
  swInertia: [0, 200],
  swMagnetic: [0, 200],
  swReboundSpeed: [40, 220],
  swAnimationSpeed: [40, 220],
  swMaxRecent: [2, 16],
  swMaxFavorites: [1, 12],
  // Liquid Glass Collapsible Toolbar (Runway Reveal)
  ctbRunwayDelayMs: [0, 600],
  ctbRunwayDurationMs: [140, 700],
});

const DEFAULT_CONFIG = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  enabled: true,
  glassEnabled: true,
  activePresetId: 'apple-dark-glass',
  themeMode: 'auto',
  performanceMode: 'quality',
  reducedMotion: 'auto',
  autoDegradeLowEnd: true,
  debugPort: DEFAULT_DEBUG_PORT,

  material: Object.freeze({
    opacity: 34,
    blur: 28,
    refractionStrength: 52,
    saturation: 150,
    innerBrightness: 52,
    edgeHighlight: 64,
    borderOpacity: 38,
    shadowIntensity: 54,
    borderRadius: 24,
    smartTextTransparency: true,
  }),

  refraction: Object.freeze({
    environmentAware: true,
    dynamicRefraction: true,
    envColorInfluence: 42,
    ambientLight: 52,
    highlightAngle: 135,
    highlightPosition: 24,
    edgeRefraction: 60,
    lightingSpeed: 85,
    mouseFollowLight: true,
    edgeFlowHighlight: false,
  }),

  sizing: Object.freeze({
    autoExpand: true,
    minHeight: 56,
    maxHeight: 220,
    minWidth: 320,
    maxWidth: 900,
    paddingX: 18,
    paddingY: 12,
    fontSize: 15,
    sendButtonSize: 34,
    bottomOffset: 18,
  }),

  animation: Object.freeze({
    hoverFeedback: true,
    focusAnimation: true,
    sendAnimation: true,
    dynamicRadiusShift: true,
    animationSpeed: 100,
    animationIntensity: 58,
  }),

  controlCenter: Object.freeze({
    visible: true,
    expanded: false,
    x: null,
    y: null,
    dockCorner: 'bottom-right',
  }),

  sidebar: Object.freeze({
    enabled: true,
    syncWithComposer: true,
    floatingInset: true,
    borderRadius: 20,
    rowGlassHighlight: true,
    opacityScale: 100,
    dragStretchEnabled: true,
    dragStretchIntensity: 115,
    dragRefractionBoost: 120,
  }),

  sessionSwitcher: Object.freeze({
    sidebarLensEnabled: true,
    menubarLensEnabled: true,
    topEnabled: false,
    bottomEnabled: false,
    adaptiveSizing: true,
    matchComposerWidth: true,
    capsuleWidth: 148,
    capsuleHeight: 32,
    capsuleGap: 8,
    capsuleOpacity: 36,
    backdropBlur: 24,
    refractionStrength: 58,
    stretchIntensity: 115,
    inertiaIntensity: 105,
    magneticStrength: 115,
    reboundSpeed: 115,
    animationSpeed: 105,
    maxRecentCount: 7,
    maxFavoriteCount: 5,
    favoriteIds: Object.freeze([]),
    customOrder: Object.freeze([]),
    reorderMode: false,
  }),

  collapsibleToolbar: Object.freeze({
    enabled: true,
    defaultExpanded: false,
    rememberState: true,
    expanded: false,
    runwayDelayMs: 300,
    runwayDurationMs: 320,
  }),

  globalSurfaces: Object.freeze({
    ambientBackdrop: true,
    conversationStream: true,
    modalsAndPopovers: true,
    workbenchPanes: true,
    secondaryPages: true,
    microAnimations: true,
  }),

  customPresets: Object.freeze([]),
});

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampBound(key, val, fallback) {
  const bounds = PARAM_BOUNDS[key];
  if (!bounds) return fallback;
  return clampNum(val, bounds[0], bounds[1], fallback);
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function sanitizeMaterial(raw = {}, base = DEFAULT_CONFIG.material) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    opacity: clampBound('opacity', src.opacity, base.opacity),
    blur: clampBound('blur', src.blur, base.blur),
    refractionStrength: clampBound('refractionStrength', src.refractionStrength, base.refractionStrength),
    saturation: clampBound('saturation', src.saturation, base.saturation),
    innerBrightness: clampBound('innerBrightness', src.innerBrightness, base.innerBrightness),
    edgeHighlight: clampBound('edgeHighlight', src.edgeHighlight, base.edgeHighlight),
    borderOpacity: clampBound('borderOpacity', src.borderOpacity, base.borderOpacity),
    shadowIntensity: clampBound('shadowIntensity', src.shadowIntensity, base.shadowIntensity),
    borderRadius: clampBound('borderRadius', src.borderRadius, base.borderRadius),
    smartTextTransparency:
      typeof src.smartTextTransparency === 'boolean'
        ? src.smartTextTransparency
        : base.smartTextTransparency !== false,
  };
}

function sanitizeRefraction(raw = {}, base = DEFAULT_CONFIG.refraction) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    environmentAware: typeof src.environmentAware === 'boolean' ? src.environmentAware : base.environmentAware,
    dynamicRefraction: typeof src.dynamicRefraction === 'boolean' ? src.dynamicRefraction : base.dynamicRefraction,
    envColorInfluence: clampBound('envColorInfluence', src.envColorInfluence, base.envColorInfluence),
    ambientLight: clampBound('ambientLight', src.ambientLight, base.ambientLight),
    highlightAngle: clampBound('highlightAngle', src.highlightAngle, base.highlightAngle),
    highlightPosition: clampBound('highlightPosition', src.highlightPosition, base.highlightPosition),
    edgeRefraction: clampBound('edgeRefraction', src.edgeRefraction, base.edgeRefraction),
    lightingSpeed: clampBound('lightingSpeed', src.lightingSpeed, base.lightingSpeed),
    mouseFollowLight: typeof src.mouseFollowLight === 'boolean' ? src.mouseFollowLight : base.mouseFollowLight,
    edgeFlowHighlight: typeof src.edgeFlowHighlight === 'boolean' ? src.edgeFlowHighlight : base.edgeFlowHighlight,
  };
}

function sanitizeSizing(raw = {}, base = DEFAULT_CONFIG.sizing) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const minHeight = clampBound('minHeight', src.minHeight, base.minHeight);
  let maxHeight = clampBound('maxHeight', src.maxHeight, base.maxHeight);
  if (maxHeight < minHeight + 24) maxHeight = Math.min(PARAM_BOUNDS.maxHeight[1], minHeight + 24);

  const minWidth = clampBound('minWidth', src.minWidth, base.minWidth);
  let maxWidth = clampBound('maxWidth', src.maxWidth, base.maxWidth);
  if (maxWidth < minWidth + 40) maxWidth = Math.min(PARAM_BOUNDS.maxWidth[1], minWidth + 40);

  return {
    autoExpand: typeof src.autoExpand === 'boolean' ? src.autoExpand : base.autoExpand,
    minHeight,
    maxHeight,
    minWidth,
    maxWidth,
    paddingX: clampBound('paddingX', src.paddingX, base.paddingX),
    paddingY: clampBound('paddingY', src.paddingY, base.paddingY),
    fontSize: clampBound('fontSize', src.fontSize, base.fontSize),
    sendButtonSize: clampBound('sendButtonSize', src.sendButtonSize, base.sendButtonSize),
    bottomOffset: clampBound('bottomOffset', src.bottomOffset, base.bottomOffset),
  };
}

function sanitizeAnimation(raw = {}, base = DEFAULT_CONFIG.animation) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    hoverFeedback: typeof src.hoverFeedback === 'boolean' ? src.hoverFeedback : base.hoverFeedback,
    focusAnimation: typeof src.focusAnimation === 'boolean' ? src.focusAnimation : base.focusAnimation,
    sendAnimation: typeof src.sendAnimation === 'boolean' ? src.sendAnimation : base.sendAnimation,
    dynamicRadiusShift: typeof src.dynamicRadiusShift === 'boolean' ? src.dynamicRadiusShift : base.dynamicRadiusShift,
    animationSpeed: clampBound('animationSpeed', src.animationSpeed, base.animationSpeed),
    animationIntensity: clampBound('animationIntensity', src.animationIntensity, base.animationIntensity),
  };
}

function sanitizeControlCenter(raw = {}, base = DEFAULT_CONFIG.controlCenter) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validCoord = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= -40 && v <= 10000 ? Math.round(v) : null);
  return {
    visible: typeof src.visible === 'boolean' ? src.visible : base.visible,
    expanded: typeof src.expanded === 'boolean' ? src.expanded : base.expanded,
    x: src.x === null ? null : validCoord(src.x ?? base.x),
    y: src.y === null ? null : validCoord(src.y ?? base.y),
    dockCorner: DOCK_CORNERS.includes(src.dockCorner) ? src.dockCorner : base.dockCorner,
  };
}

function sanitizeSidebar(raw = {}, base = DEFAULT_CONFIG.sidebar) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    syncWithComposer: typeof src.syncWithComposer === 'boolean' ? src.syncWithComposer : base.syncWithComposer,
    floatingInset: typeof src.floatingInset === 'boolean' ? src.floatingInset : base.floatingInset,
    borderRadius: clampBound('sidebarRadius', src.borderRadius, base.borderRadius),
    rowGlassHighlight: typeof src.rowGlassHighlight === 'boolean' ? src.rowGlassHighlight : base.rowGlassHighlight,
    opacityScale: clampBound('sidebarOpacityScale', src.opacityScale, base.opacityScale),
    dragStretchEnabled: typeof src.dragStretchEnabled === 'boolean' ? src.dragStretchEnabled : base.dragStretchEnabled,
    dragStretchIntensity: clampBound('dragStretchIntensity', src.dragStretchIntensity, base.dragStretchIntensity),
    dragRefractionBoost: clampBound('dragRefractionBoost', src.dragRefractionBoost, base.dragRefractionBoost),
  };
}

function sanitizeSessionSwitcher(raw = {}, base = DEFAULT_CONFIG.sessionSwitcher) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cleanIdList = (arr, fallback) => {
    const list = Array.isArray(arr) ? arr : fallback;
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const v of list) {
      const id = String(v || '').trim().slice(0, 96);
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(id);
        if (out.length >= 48) break;
      }
    }
    return out;
  };
  return {
    sidebarLensEnabled:
      typeof src.sidebarLensEnabled === 'boolean' ? src.sidebarLensEnabled : base.sidebarLensEnabled !== false,
    menubarLensEnabled:
      typeof src.menubarLensEnabled === 'boolean' ? src.menubarLensEnabled : base.menubarLensEnabled !== false,
    topEnabled: typeof src.topEnabled === 'boolean' ? src.topEnabled : base.topEnabled,
    bottomEnabled: typeof src.bottomEnabled === 'boolean' ? src.bottomEnabled : base.bottomEnabled,
    adaptiveSizing: typeof src.adaptiveSizing === 'boolean' ? src.adaptiveSizing : base.adaptiveSizing !== false,
    matchComposerWidth:
      typeof src.matchComposerWidth === 'boolean' ? src.matchComposerWidth : base.matchComposerWidth !== false,
    capsuleWidth: clampBound('swCapsuleWidth', src.capsuleWidth, base.capsuleWidth),
    capsuleHeight: clampBound('swCapsuleHeight', src.capsuleHeight, base.capsuleHeight),
    capsuleGap: clampBound('swCapsuleGap', src.capsuleGap, base.capsuleGap),
    capsuleOpacity: clampBound('swOpacity', src.capsuleOpacity, base.capsuleOpacity),
    backdropBlur: clampBound('swBlur', src.backdropBlur, base.backdropBlur),
    refractionStrength: clampBound('swRefraction', src.refractionStrength, base.refractionStrength),
    stretchIntensity: clampBound('swStretch', src.stretchIntensity, base.stretchIntensity),
    inertiaIntensity: clampBound('swInertia', src.inertiaIntensity, base.inertiaIntensity),
    magneticStrength: clampBound('swMagnetic', src.magneticStrength, base.magneticStrength),
    reboundSpeed: clampBound('swReboundSpeed', src.reboundSpeed, base.reboundSpeed),
    animationSpeed: clampBound('swAnimationSpeed', src.animationSpeed, base.animationSpeed),
    maxRecentCount: clampBound('swMaxRecent', src.maxRecentCount, base.maxRecentCount),
    maxFavoriteCount: clampBound('swMaxFavorites', src.maxFavoriteCount, base.maxFavoriteCount),
    favoriteIds: cleanIdList(src.favoriteIds, base.favoriteIds),
    customOrder: cleanIdList(src.customOrder, base.customOrder),
    reorderMode: typeof src.reorderMode === 'boolean' ? src.reorderMode : Boolean(base.reorderMode),
  };
}

function sanitizeCollapsibleToolbar(raw = {}, base = DEFAULT_CONFIG.collapsibleToolbar) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fallback = base && typeof base === 'object' ? base : DEFAULT_CONFIG.collapsibleToolbar;
  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : fallback.enabled !== false,
    defaultExpanded:
      typeof src.defaultExpanded === 'boolean' ? src.defaultExpanded : Boolean(fallback.defaultExpanded),
    rememberState:
      typeof src.rememberState === 'boolean' ? src.rememberState : fallback.rememberState !== false,
    expanded: typeof src.expanded === 'boolean' ? src.expanded : Boolean(fallback.expanded),
    runwayDelayMs: clampBound('ctbRunwayDelayMs', src.runwayDelayMs, fallback.runwayDelayMs ?? 300),
    runwayDurationMs: clampBound('ctbRunwayDurationMs', src.runwayDurationMs, fallback.runwayDurationMs ?? 320),
  };
}

function sanitizeGlobalSurfaces(raw = {}, base = DEFAULT_CONFIG.globalSurfaces) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fb = base && typeof base === 'object' ? base : DEFAULT_CONFIG.globalSurfaces;
  const boolOr = (val, defVal) => (typeof val === 'boolean' ? val : defVal !== false);
  return {
    ambientBackdrop: boolOr(src.ambientBackdrop, fb.ambientBackdrop),
    conversationStream: boolOr(src.conversationStream, fb.conversationStream),
    modalsAndPopovers: boolOr(src.modalsAndPopovers, fb.modalsAndPopovers),
    workbenchPanes: boolOr(src.workbenchPanes, fb.workbenchPanes),
    secondaryPages: boolOr(src.secondaryPages, fb.secondaryPages),
    microAnimations: boolOr(src.microAnimations, fb.microAnimations),
  };
}

function sanitizeCustomPreset(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 64);
  const name = String(raw.name || '').trim().slice(0, 48);
  if (!id || !name) return null;
  const description = String(raw.description || '').trim().slice(0, 140);
  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  return {
    id,
    name,
    description,
    builtin: false,
    createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
    updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : Date.now(),
    settings: {
      themeMode: THEME_MODES.includes(settings.themeMode) ? settings.themeMode : 'auto',
      material: sanitizeMaterial(settings.material),
      refraction: sanitizeRefraction(settings.refraction),
      sizing: sanitizeSizing(settings.sizing),
      animation: sanitizeAnimation(settings.animation),
    },
  };
}

function sanitizeConfig(raw = {}, existing = DEFAULT_CONFIG) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = existing && typeof existing === 'object' ? existing : DEFAULT_CONFIG;

  const rawPresets = Array.isArray(src.customPresets)
    ? src.customPresets
    : Array.isArray(base.customPresets)
      ? base.customPresets
      : [];
  const seen = new Set();
  const customPresets = [];
  for (const item of rawPresets) {
    const clean = sanitizeCustomPreset(item);
    if (clean && !seen.has(clean.id)) {
      seen.add(clean.id);
      customPresets.push(clean);
      if (customPresets.length >= 64) break;
    }
  }

  const rawPort = Number(src.debugPort ?? base.debugPort ?? DEFAULT_DEBUG_PORT);
  const debugPort = Number.isInteger(rawPort) && rawPort >= 1024 && rawPort <= 65535 ? rawPort : DEFAULT_DEBUG_PORT;

  return {
    schemaVersion: SCHEMA_VERSION,
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled !== false,
    glassEnabled: typeof src.glassEnabled === 'boolean' ? src.glassEnabled : base.glassEnabled !== false,
    activePresetId: typeof src.activePresetId === 'string' && src.activePresetId.trim()
      ? src.activePresetId.trim().slice(0, 64)
      : (base.activePresetId || 'apple-dark-glass'),
    themeMode: THEME_MODES.includes(src.themeMode) ? src.themeMode : (THEME_MODES.includes(base.themeMode) ? base.themeMode : 'auto'),
    performanceMode: PERFORMANCE_MODES.includes(src.performanceMode)
      ? src.performanceMode
      : (PERFORMANCE_MODES.includes(base.performanceMode) ? base.performanceMode : 'quality'),
    reducedMotion: REDUCED_MOTION_MODES.includes(src.reducedMotion)
      ? src.reducedMotion
      : (REDUCED_MOTION_MODES.includes(base.reducedMotion) ? base.reducedMotion : 'auto'),
    autoDegradeLowEnd: typeof src.autoDegradeLowEnd === 'boolean' ? src.autoDegradeLowEnd : base.autoDegradeLowEnd !== false,
    debugPort,
    material: sanitizeMaterial(src.material, base.material || DEFAULT_CONFIG.material),
    refraction: sanitizeRefraction(src.refraction, base.refraction || DEFAULT_CONFIG.refraction),
    sizing: sanitizeSizing(src.sizing, base.sizing || DEFAULT_CONFIG.sizing),
    animation: sanitizeAnimation(src.animation, base.animation || DEFAULT_CONFIG.animation),
    controlCenter: sanitizeControlCenter(src.controlCenter, base.controlCenter || DEFAULT_CONFIG.controlCenter),
    sidebar: sanitizeSidebar(src.sidebar, base.sidebar || DEFAULT_CONFIG.sidebar),
    sessionSwitcher: sanitizeSessionSwitcher(src.sessionSwitcher, base.sessionSwitcher || DEFAULT_CONFIG.sessionSwitcher),
    collapsibleToolbar: sanitizeCollapsibleToolbar(
      src.collapsibleToolbar,
      base.collapsibleToolbar || DEFAULT_CONFIG.collapsibleToolbar,
    ),
    globalSurfaces: sanitizeGlobalSurfaces(
      src.globalSurfaces,
      base.globalSurfaces || DEFAULT_CONFIG.globalSurfaces,
    ),
    customPresets,
  };
}

function mergeConfigPatch(current, patch) {
  const base = sanitizeConfig(current);
  if (!patch || typeof patch !== 'object') return base;
  return sanitizeConfig(
    {
      ...base,
      ...patch,
      material: patch.material ? { ...base.material, ...patch.material } : base.material,
      refraction: patch.refraction ? { ...base.refraction, ...patch.refraction } : base.refraction,
      sizing: patch.sizing ? { ...base.sizing, ...patch.sizing } : base.sizing,
      animation: patch.animation ? { ...base.animation, ...patch.animation } : base.animation,
      controlCenter: patch.controlCenter ? { ...base.controlCenter, ...patch.controlCenter } : base.controlCenter,
      sidebar: patch.sidebar ? { ...base.sidebar, ...patch.sidebar } : base.sidebar,
      sessionSwitcher: patch.sessionSwitcher
        ? { ...base.sessionSwitcher, ...patch.sessionSwitcher }
        : base.sessionSwitcher,
      collapsibleToolbar: patch.collapsibleToolbar
        ? { ...base.collapsibleToolbar, ...patch.collapsibleToolbar }
        : base.collapsibleToolbar,
      globalSurfaces: patch.globalSurfaces
        ? { ...base.globalSurfaces, ...patch.globalSurfaces }
        : base.globalSurfaces,
      customPresets: Array.isArray(patch.customPresets) ? patch.customPresets : base.customPresets,
    },
    base,
  );
}

// --- module: src/shared/presets.mjs ---
// Six curated Apple Liquid Glass presets + custom preset helpers.
// Restrained, architectural Apple industrial design — zero neon or gaudy gradients.


const BUILTIN_PRESETS = Object.freeze([
  Object.freeze({
    id: 'apple-light-glass',
    name: 'Apple Light Glass',
    badge: 'Daylight',
    description: '通透明亮的苹果浅色光学玻璃，细腻银白高光边棱与自然柔和景深。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(255,255,255,0.92), rgba(236,238,244,0.68))',
    settings: Object.freeze({
      themeMode: 'light',
      material: Object.freeze({
        opacity: 38,
        blur: 26,
        refractionStrength: 48,
        saturation: 155,
        innerBrightness: 62,
        edgeHighlight: 72,
        borderOpacity: 48,
        shadowIntensity: 32,
        borderRadius: 24,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: true,
        envColorInfluence: 36,
        ambientLight: 58,
        highlightAngle: 135,
        highlightPosition: 24,
        edgeRefraction: 56,
        lightingSpeed: 85,
        mouseFollowLight: true,
        edgeFlowHighlight: false,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: true,
        dynamicRadiusShift: true,
        animationSpeed: 100,
        animationIntensity: 55,
      }),
    }),
  }),
  Object.freeze({
    id: 'apple-dark-glass',
    name: 'Apple Dark Glass',
    badge: 'Default',
    description: '深邃克制的苹果暗色曜石玻璃，微透背景层次与发丝级铂金边缘反光。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(46,48,56,0.88), rgba(22,23,28,0.82))',
    settings: Object.freeze({
      themeMode: 'auto',
      material: Object.freeze({
        opacity: 34,
        blur: 28,
        refractionStrength: 52,
        saturation: 150,
        innerBrightness: 52,
        edgeHighlight: 64,
        borderOpacity: 38,
        shadowIntensity: 54,
        borderRadius: 24,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: true,
        envColorInfluence: 42,
        ambientLight: 52,
        highlightAngle: 135,
        highlightPosition: 24,
        edgeRefraction: 60,
        lightingSpeed: 85,
        mouseFollowLight: true,
        edgeFlowHighlight: false,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: true,
        dynamicRadiusShift: true,
        animationSpeed: 100,
        animationIntensity: 58,
      }),
    }),
  }),
  Object.freeze({
    id: 'crystal-clear',
    name: 'Crystal Clear',
    badge: 'Optical',
    description: '高透纯净水晶玻璃，低底色遮挡、清晰边缘透镜折射与清澈光学通透感。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(255,255,255,0.38), rgba(200,206,218,0.14))',
    settings: Object.freeze({
      themeMode: 'auto',
      material: Object.freeze({
        opacity: 12,
        blur: 14,
        refractionStrength: 76,
        saturation: 165,
        innerBrightness: 58,
        edgeHighlight: 80,
        borderOpacity: 50,
        shadowIntensity: 40,
        borderRadius: 26,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: true,
        envColorInfluence: 52,
        ambientLight: 66,
        highlightAngle: 128,
        highlightPosition: 20,
        edgeRefraction: 78,
        lightingSpeed: 95,
        mouseFollowLight: true,
        edgeFlowHighlight: false,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: true,
        dynamicRadiusShift: true,
        animationSpeed: 105,
        animationIntensity: 62,
      }),
    }),
  }),
  Object.freeze({
    id: 'frosted-glass',
    name: 'Frosted Glass',
    badge: 'Satin',
    description: '温润绸缎磨砂玻璃，40px 深度柔焦扩散与极佳长文本阅读对比度。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(168,174,186,0.58), rgba(108,114,126,0.44))',
    settings: Object.freeze({
      themeMode: 'auto',
      material: Object.freeze({
        opacity: 56,
        blur: 40,
        refractionStrength: 28,
        saturation: 135,
        innerBrightness: 50,
        edgeHighlight: 48,
        borderOpacity: 34,
        shadowIntensity: 48,
        borderRadius: 22,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: true,
        envColorInfluence: 32,
        ambientLight: 44,
        highlightAngle: 142,
        highlightPosition: 28,
        edgeRefraction: 34,
        lightingSpeed: 75,
        mouseFollowLight: true,
        edgeFlowHighlight: false,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: true,
        dynamicRadiusShift: true,
        animationSpeed: 95,
        animationIntensity: 50,
      }),
    }),
  }),
  Object.freeze({
    id: 'ultra-liquid',
    name: 'Ultra Liquid',
    badge: 'Sculpted',
    description: '高曲率液态透镜玻璃，饱满曲面边缘折射、灵动光标柔光与空间悬浮层次。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(240,242,248,0.68), rgba(148,156,172,0.28), rgba(255,255,255,0.52))',
    settings: Object.freeze({
      themeMode: 'auto',
      material: Object.freeze({
        opacity: 22,
        blur: 24,
        refractionStrength: 92,
        saturation: 178,
        innerBrightness: 62,
        edgeHighlight: 88,
        borderOpacity: 56,
        shadowIntensity: 62,
        borderRadius: 28,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: true,
        envColorInfluence: 64,
        ambientLight: 72,
        highlightAngle: 126,
        highlightPosition: 18,
        edgeRefraction: 90,
        lightingSpeed: 105,
        mouseFollowLight: true,
        edgeFlowHighlight: true,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: true,
        dynamicRadiusShift: true,
        animationSpeed: 110,
        animationIntensity: 74,
      }),
    }),
  }),
  Object.freeze({
    id: 'minimal-glass',
    name: 'Minimal Glass',
    badge: 'Quiet',
    description: '极简静谧半透玻璃，弱化反光与动效干扰，专注纯粹码字与对话。',
    builtin: true,
    accentPreview: 'linear-gradient(145deg, rgba(120,124,134,0.34), rgba(76,80,90,0.24))',
    settings: Object.freeze({
      themeMode: 'auto',
      material: Object.freeze({
        opacity: 48,
        blur: 18,
        refractionStrength: 18,
        saturation: 118,
        innerBrightness: 48,
        edgeHighlight: 32,
        borderOpacity: 24,
        shadowIntensity: 26,
        borderRadius: 20,
      }),
      refraction: Object.freeze({
        environmentAware: true,
        dynamicRefraction: false,
        envColorInfluence: 22,
        ambientLight: 30,
        highlightAngle: 140,
        highlightPosition: 30,
        edgeRefraction: 20,
        lightingSpeed: 70,
        mouseFollowLight: false,
        edgeFlowHighlight: false,
      }),
      animation: Object.freeze({
        hoverFeedback: true,
        focusAnimation: true,
        sendAnimation: false,
        dynamicRadiusShift: false,
        animationSpeed: 90,
        animationIntensity: 35,
      }),
    }),
  }),
]);

function getAllPresets(config = DEFAULT_CONFIG) {
  const custom = Array.isArray(config?.customPresets) ? config.customPresets : [];
  return [...BUILTIN_PRESETS, ...custom];
}

function findPresetById(presetId, config = DEFAULT_CONFIG) {
  const id = String(presetId || '').trim();
  if (!id) return null;
  return getAllPresets(config).find((p) => p.id === id) || null;
}

function applyPresetToConfig(config, presetId) {
  const preset = findPresetById(presetId, config);
  if (!preset) return null;
  const s = preset.settings || {};
  return mergeConfigPatch(config, {
    activePresetId: preset.id,
    ...(s.themeMode ? { themeMode: s.themeMode } : {}),
    ...(s.material ? { material: deepClone(s.material) } : {}),
    ...(s.refraction ? { refraction: deepClone(s.refraction) } : {}),
    ...(s.sizing ? { sizing: deepClone(s.sizing) } : {}),
    ...(s.animation ? { animation: deepClone(s.animation) } : {}),
  });
}

function createCustomPresetFromConfig(config, { name, description = '', id = '' } = {}) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Preset name is required');
  const slug =
    String(id || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-') ||
    `custom-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'glass'}-${Date.now().toString(36).slice(-4)}`;

  if (BUILTIN_PRESETS.some((p) => p.id === slug)) {
    throw new Error(`Preset id "${slug}" conflicts with a built-in preset`);
  }

  return sanitizeCustomPreset({
    id: slug,
    name: cleanName,
    description: description || `基于 ${config.activePresetId || '当前参数'} 保存的自定义预设`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    settings: {
      themeMode: config.themeMode,
      material: deepClone(config.material),
      refraction: deepClone(config.refraction),
      sizing: deepClone(config.sizing),
      animation: deepClone(config.animation),
    },
  });
}

// --- module: src/shared/host-selectors.mjs ---
// Resilient Antigravity 2.x + Web/Workbench Chat Composer Selector Registry
// Verified directly against live Antigravity 2.38+ DOM hierarchy.

const COMPOSER_SELECTORS = Object.freeze({
  // Preferred dedicated visual card inside Antigravity composer
  primaryCard: [
    '.surface-composer-card',
  ],

  // Fallback outer composer containers (Workbench / Web / legacy Antigravity)
  container: [
    '.surface-composer-card',
    '#antigravity\\.agentSidePanelInputBox',
    '[data-testid="agent-input-box"]',
    '.agy-composer',
    '[data-testid="chat-composer"]',
    '[data-testid="composer-container"]',
    '[data-lgc-demo-composer]',
  ],

  // Outer wrapper shells around .surface-composer-card that carry borders/backgrounds to neutralize
  shellWrappers: [
    '#antigravity\\.agentSidePanelInputBox',
    '.surface-composer',
    '[data-testid="agent-input-box"]',
  ],

  // Editable text input inside composer (Antigravity uses role="combobox" contenteditable div)
  editor: [
    '[data-testid="composer-editor"]',
    '[role="combobox"][contenteditable="true"]',
    '.ProseMirror[contenteditable="true"]',
    'div[role="textbox"][contenteditable="true"]',
    '[contenteditable="true"]',
    'textarea',
  ],

  // Footer / toolbar inside composer holding attach, model picker, send/cancel button
  footer: [
    '.agy-composer-footer',
    '[data-testid="composer-footer"]',
    '[data-testid="agent-input-footer"]',
    '[data-testid="input-box-bottom-toolbar"]',
    'footer',
  ],

  // Send / Submit / Cancel primary action button inside composer
  sendButton: [
    '[data-testid="send-button"]',
    '[data-testid="submit-button"]',
    '[data-testid="composer-send-button"]',
    '[data-testid="input-cancel-button"]',
    'button[type="submit"]',
    'button[aria-label*="send" i]',
    'button[aria-label*="submit" i]',
    'button[aria-label*="发送"]',
    'button[aria-label*="取消"]',
    'button[title*="send" i]',
    'button[title*="发送"]',
  ],

  // Secondary capsule/icon controls inside composer footer (attach, context, model, permissions)
  attachButton: [
    '[data-testid="attach-button"]',
    '[data-testid="composer-attach-button"]',
    'button[aria-label*="上下文"]',
    'button[aria-label*="context" i]',
    'button[aria-label*="attach" i]',
    'button[aria-label*="upload" i]',
    'button[aria-label*="附件"]',
    'button[aria-label*="上传"]',
    '.agy-composer-footer > div:nth-child(1) > button[aria-haspopup="menu"]',
    '[data-testid="model-selector-trigger"]',
    '[data-testid="permissions-selector-trigger"]',
  ],

  // Scrollable conversation viewport behind the composer
  scrollViewport: [
    '[data-testid="autoscroll-viewport"]',
    '[data-ag-autoscroll="true"]',
    '.agy-scroll-viewport',
    '[data-testid="conversation-view"] [data-radix-scroll-area-viewport]',
    '[data-testid="conversation-view"] .overflow-y-auto',
    '[data-lgc-scroll-viewport]',
  ],

  // Parent chat column container
  chatColumn: [
    '[data-testid="conversation-view"]',
    '[data-cascade-id]',
    '[data-testid="main-content-body"]',
    '.agy-conversation',
    '[data-lgc-chat-column]',
    'main',
  ],

  // Excluded ancestor regions
  excludeAncestors: [
    '#agy-lgc-fcc-host',
    '[data-agy-lgc-studio-root]',
    '.monaco-editor',
    '[role="dialog"][data-agy-lgc-ignore]',
  ],
});

const SIDEBAR_SELECTORS = Object.freeze({
  split: ['[data-testid="sidebar-split"]'],
  panel: [
    '[data-testid="sidebar-split"] .bg-sidebar',
    '[data-testid="sidebar-split"] > div:first-child',
    '[data-lgc-sidebar-panel]',
  ],
  navContainer: ['[data-testid="sidebar-navigation-items"]'],
  convList: ['[data-testid="conversation-list-sidebar"]'],
  rows: ['[data-testid="conversation-row-sidebar"]', '.agy-sidebar-row'],
  stickyHeaders: ['[data-sidebar-section-drop-id]'],
  iconButtons: [
    '[data-testid="sidebar-toggle"]',
    '[data-testid="sidebar-search-button"]',
    '[data-testid="sidebar-add-project-button"]',
    '[data-testid="customize-sidebar-button"]',
  ],
});

function joinSelectors(list) {
  return Array.isArray(list) ? list.join(', ') : '';
}

// --- module: src/core/glass-tokens.mjs ---
// Pure optical token calculator for Apple Liquid Glass (Plan A / Glassflow UI).
// Restrained neutral Apple industrial palette — zero neon, full responsive dynamic range on every parameter.


function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function relativeLuminance(r, g, b) {
  const toLin = (c) => {
    const s = clamp(c, 0, 255) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function rgbaStr(rgb, alpha) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${a.toFixed(3)})`;
}

function parseCssColor(str) {
  if (!str || typeof str !== 'string') return null;
  const s = str.trim().toLowerCase();
  if (!s || s === 'transparent' || s === 'none') return null;

  const rgba = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
  if (rgba) {
    let a = 1;
    if (rgba[4] !== undefined) {
      a = rgba[4].endsWith('%') ? parseFloat(rgba[4]) / 100 : parseFloat(rgba[4]);
    }
    if (!Number.isFinite(a) || a <= 0.01) return null;
    return {
      r: clamp(Math.round(parseFloat(rgba[1])), 0, 255),
      g: clamp(Math.round(parseFloat(rgba[2])), 0, 255),
      b: clamp(Math.round(parseFloat(rgba[3])), 0, 255),
      a: clamp(a, 0, 1),
    };
  }

  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    const h = hex[1];
    if (h.length === 3) {
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
        a: 1,
      };
    }
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  return null;
}

function resolveEffectivePerf(config, capabilities = {}) {
  const mode = config.performanceMode || 'quality';
  const prefersReduced = Boolean(capabilities.prefersReducedMotion);
  const lowEnd = Boolean(capabilities.isLowEndDevice);
  const supportsBackdrop = capabilities.supportsBackdrop !== false;
  const supportsSvgBackdrop = Boolean(capabilities.supportsSvgBackdrop);

  let tier = mode;
  if (config.autoDegradeLowEnd && lowEnd && tier === 'quality') {
    tier = 'balanced';
  }
  if (!supportsBackdrop) {
    tier = 'performance';
  }

  const reduceMotion =
    config.reducedMotion === 'on' || (config.reducedMotion === 'auto' && prefersReduced);

  return {
    tier,
    reduceMotion,
    supportsBackdrop,
    enableSvgRefraction:
      tier !== 'performance' &&
      supportsBackdrop &&
      supportsSvgBackdrop &&
      Boolean(config.glassEnabled) &&
      Boolean(config.refraction?.dynamicRefraction),
    enableMouseLight:
      tier !== 'performance' &&
      !reduceMotion &&
      Boolean(config.refraction?.mouseFollowLight),
    enableEdgeFlow:
      tier === 'quality' &&
      !reduceMotion &&
      Boolean(config.refraction?.edgeFlowHighlight),
    sampleThrottleMs: tier === 'quality' ? 140 : tier === 'balanced' ? 280 : 600,
  };
}

function resolveEffectiveTheme(config, envSample = {}) {
  if (config.themeMode === 'light') return 'light';
  if (config.themeMode === 'dark') return 'dark';
  if (envSample.detectedTheme === 'light' || envSample.detectedTheme === 'dark') {
    return envSample.detectedTheme;
  }
  if (typeof envSample.luma === 'number') {
    return envSample.luma >= 0.44 ? 'light' : 'dark';
  }
  return 'dark';
}

function computeGlassTokens(rawConfig, rawEnv = {}, capabilities = {}) {
  const cfg = sanitizeConfig(rawConfig);
  const perf = resolveEffectivePerf(cfg, capabilities);
  const theme = resolveEffectiveTheme(cfg, rawEnv);
  const isLight = theme === 'light';

  const m = cfg.material;
  const r = cfg.refraction;
  const s = cfg.sizing;
  const a = cfg.animation;
  const sb = cfg.sidebar || {};

  // Neutral Apple architectural fallback colors (graphite in dark, warm quartz in light — zero artificial blue!)
  const defaultEnvRgb = isLight ? [245, 246, 248] : [22, 23, 27];
  const envAvg = Array.isArray(rawEnv.avgRgb) ? rawEnv.avgRgb : defaultEnvRgb;
  const envLeft = Array.isArray(rawEnv.leftRgb) ? rawEnv.leftRgb : envAvg;
  const envCenter = Array.isArray(rawEnv.centerRgb) ? rawEnv.centerRgb : envAvg;
  const envRight = Array.isArray(rawEnv.rightRgb) ? rawEnv.rightRgb : envAvg;

  const glassOn = cfg.enabled && cfg.glassEnabled;
  const refractOn = glassOn && r.dynamicRefraction && perf.tier !== 'performance';
  const envInfluence = glassOn && r.environmentAware ? (r.envColorInfluence / 100) * 0.48 : 0;

  // Pure neutral optical base: obsidian slate [24, 25, 30] in dark, gallery crystal [253, 253, 255] in light
  const neutralBase = isLight ? [253, 253, 255] : [24, 25, 30];
  const tintedEnv = isLight ? mixRgb([248, 249, 252], envAvg, 0.45) : envAvg;
  const bodyRgb = mixRgb(neutralBase, tintedEnv, envInfluence);

  // Full continuous 0-100% opacity curve (0% = ultra-clear 0.02 crystal, 100% = dense 0.90 frosted quartz)
  const opacityNorm = clamp(m.opacity / 100, 0, 1);
  const baseAlpha = glassOn
    ? clamp(0.02 + opacityNorm * 0.88, 0.02, 0.90)
    : isLight
      ? 0.95
      : 0.94;

  const blurPx = glassOn
    ? perf.tier === 'performance'
      ? Math.min(m.blur, 14)
      : perf.tier === 'balanced'
        ? Math.min(m.blur, 34)
        : m.blur
    : 0;

  const satPct = glassOn ? clamp(m.saturation, 0, 200) : 100;
  // Inner brightness has clear, perceptible optical range (0 = smoked 0.78, 50 = neutral 1.01, 100 = luminous 1.26)
  const brightnessFactor = glassOn
    ? (isLight ? 0.86 + (m.innerBrightness / 100) * 0.30 : 0.78 + (m.innerBrightness / 100) * 0.48)
    : 1;
  const contrastFactor = glassOn ? (isLight ? 1.02 : 1.04) : 1;

  // Internal ambient sheen & subtle meniscus reflection
  const ambientNorm = r.ambientLight / 100;
  const brightNorm = m.innerBrightness / 100;
  const edgeNorm = m.edgeHighlight / 100;

  const topHighlightAlpha = glassOn
    ? isLight
      ? clamp(edgeNorm * 0.88, 0, 0.92)
      : clamp(edgeNorm * 0.38, 0, 0.46)
    : 0.05;

  const topSheenSurfaceAlpha = glassOn
    ? isLight
      ? clamp(baseAlpha * 0.82 + ambientNorm * 0.22, 0.02, 0.94)
      : clamp(ambientNorm * 0.14 + brightNorm * 0.08, 0, 0.28)
    : baseAlpha;

  const causticAlpha = refractOn
    ? clamp(((r.edgeRefraction + m.refractionStrength) / 200) * (isLight ? 0.28 : 0.20), 0, 0.34)
    : 0;

  // Hairline contour & Fresnel specular rim (0..100% continuous!)
  const borderNorm = m.borderOpacity / 100;
  const outerHairlineAlpha = isLight
    ? clamp(borderNorm * 0.18, 0, 0.24)
    : clamp(borderNorm * 0.28, 0, 0.36);

  const rimBrightAlpha = glassOn
    ? isLight
      ? clamp(edgeNorm * 0.92, 0, 0.96)
      : clamp(edgeNorm * 0.56, 0, 0.68)
    : 0;

  // Spatial 3-zone environment tint
  const envZoneAlpha = glassOn && r.environmentAware
    ? clamp((r.envColorInfluence / 100) * (isLight ? 0.16 : 0.22), 0, 0.28)
    : 0;

  // Physical Apple elevation shadows (soft, neutral, zero colored neon!)
  const sh = m.shadowIntensity / 100;
  const shadowColor = isLight ? [15, 18, 24] : [0, 0, 0];
  const shadowAmbient = rgbaStr(shadowColor, sh * (isLight ? 0.14 : 0.58));
  const shadowContact = rgbaStr(shadowColor, sh * (isLight ? 0.07 : 0.34));
  const insetTop = rgbaStr([255, 255, 255], topHighlightAlpha);
  const insetBottom = rgbaStr(
    mixRgb([255, 255, 255], envCenter, envInfluence * 0.6),
    glassOn ? (isLight ? 0.44 * borderNorm : (0.06 + causticAlpha * 0.45) * borderNorm * 1.4) : 0.04,
  );
  const innerGlow = rgbaStr(
    [255, 255, 255],
    glassOn ? clamp(ambientNorm * brightNorm * (isLight ? 0.32 : 0.10), 0, 0.34) : 0,
  );

  // Subtle neutral focus ring (refined silver/graphite halo — never neon blue!)
  const focusHalo = isLight
    ? rgbaStr([15, 23, 42], 0.09 + borderNorm * 0.08)
    : rgbaStr([255, 255, 255], 0.14 + edgeNorm * 0.12);

  // Dynamic border radius when expanded to multi-line
  const expandedRadius = a.dynamicRadiusShift
    ? Math.max(14, Math.min(m.borderRadius, Math.round(m.borderRadius * 0.82)))
    : m.borderRadius;

  // Unified Animation Design Language:
  // - Standard micro-interactions: 160ms - 300ms (--lgc-anim-micro / --lgc-anim-fast)
  // - Larger panels / sidebar / dropdowns: 250ms - 400ms (--lgc-anim-panel)
  // - Reduced motion collapses all durations to 0ms and disables transform motions
  const speedScale = perf.reduceMotion ? 0 : 100 / Math.max(20, a.animationSpeed);
  const animMicroMs = perf.reduceMotion ? 0 : Math.round(clamp(210 * speedScale, 160, 300));
  const animDurMs = animMicroMs;
  const fastDurMs = perf.reduceMotion ? 0 : Math.round(clamp(165 * speedScale, 160, 240));
  const panelDurMs = perf.reduceMotion ? 0 : Math.round(clamp(320 * speedScale, 250, 400));
  const flowDurSec =
    perf.reduceMotion || r.lightingSpeed <= 0
      ? 999
      : Number(clamp((14 * 100) / Math.max(15, r.lightingSpeed), 2.2, 24).toFixed(2));
  const animIntensity = perf.reduceMotion ? 0 : a.animationIntensity / 100;

  // SVG curved-lens displacement scale (chained in single-pass backdrop-filter so it refracts real backdrop!)
  const refractCombined = m.refractionStrength * 0.6 + r.edgeRefraction * 0.4;
  const refractScale =
    perf.enableSvgRefraction && refractCombined > 1
      ? Number(((refractCombined / 100) * 22).toFixed(2))
      : 0;
  const bevelRatio = Number((0.08 + (r.edgeRefraction / 100) * 0.18).toFixed(3));

  // =========================================================================
  // Unified 3-Tier Glass Material Hierarchy (strictly distinct opacity & blur)
  // Tier 1: Primary interactive components (Composer, Top Floating Nav, Key Capsules)
  // Tier 2: Secondary panels (Left Sidebar, Stat Cards, Tool Panels, Floating Windows/Popups)
  // Tier 3: Standard interactive elements (Buttons, Secondary Menus, Toolbar Icons, Aux Actions)
  // =========================================================================
  const g1Alpha = Number(baseAlpha.toFixed(3));
  const g1Blur = blurPx;
  const g1Sat = satPct;

  const g2Alpha = Number(
    clamp(
      isLight ? baseAlpha * 1.14 + 0.06 : baseAlpha * 1.18 + 0.05,
      Math.min(0.95, g1Alpha + 0.04),
      0.94,
    ).toFixed(3),
  );
  const g2Blur = glassOn && blurPx > 0 ? Math.max(1, Math.min(blurPx - 1, Math.round(blurPx * 0.72))) : 0;
  const g2Sat = Math.max(85, Math.round(satPct * 0.9));

  const g3Alpha = Number(
    clamp(baseAlpha * 0.18, 0.018, Math.max(0.025, g1Alpha - 0.06)).toFixed(3),
  );
  const g3HoverAlpha = Number(clamp(g3Alpha + (isLight ? 0.055 : 0.072), 0.05, 0.24).toFixed(3));
  const g3Blur = glassOn && g2Blur > 0 ? Math.max(1, Math.min(g2Blur - 1, Math.round(blurPx * 0.38))) : 0;
  const g3Sat = Math.max(100, Math.round(satPct * 0.80));

  const buildBackdrop = (bPx, sPct, includeSvg) => {
    const parts = [];
    if (includeSvg && refractScale > 0) parts.push(`url(#${DOM_IDS.refractFilter})`);
    if (glassOn && perf.supportsBackdrop && bPx > 0) parts.push(`blur(${bPx}px)`);
    if (glassOn && perf.supportsBackdrop) {
      parts.push(`saturate(${sPct}%)`);
      parts.push(`brightness(${brightnessFactor.toFixed(3)})`);
      parts.push(`contrast(${contrastFactor.toFixed(3)})`);
    }
    return parts.length > 0 ? parts.join(' ') : 'none';
  };

  const g1Backdrop = buildBackdrop(g1Blur, g1Sat, true);
  const g2Backdrop = buildBackdrop(g2Blur, g2Sat, false);
  const g3Backdrop = glassOn && perf.supportsBackdrop && g3Blur > 0 ? `blur(${g3Blur}px) saturate(${g3Sat}%)` : 'none';
  const backdropFilter = g1Backdrop;

  const g1Border = isLight
    ? rgbaStr([15, 23, 42], outerHairlineAlpha)
    : rgbaStr([255, 255, 255], outerHairlineAlpha);
  const g2Border = isLight
    ? rgbaStr([15, 23, 42], outerHairlineAlpha * 0.86)
    : rgbaStr([255, 255, 255], outerHairlineAlpha * 0.84);
  const g3Border = isLight
    ? rgbaStr([15, 23, 42], outerHairlineAlpha * 0.44)
    : rgbaStr([255, 255, 255], outerHairlineAlpha * 0.44);

  const g1Bg = `linear-gradient(180deg, ${rgbaStr(isLight ? [255, 255, 255] : mixRgb(bodyRgb, [255, 255, 255], 0.24), isLight ? topSheenSurfaceAlpha : clamp(g1Alpha + topSheenSurfaceAlpha, 0.02, 0.92))} 0%, ${rgbaStr(bodyRgb, g1Alpha)} 48%, ${rgbaStr(mixRgb(bodyRgb, tintedEnv, clamp(envInfluence * 1.15, 0, 0.65)), clamp(g1Alpha * 1.04, 0.02, 0.94))} 100%)`;
  const g2Bg = `linear-gradient(180deg, ${rgbaStr(isLight ? [255, 255, 255] : mixRgb(bodyRgb, [255, 255, 255], 0.16), clamp(g2Alpha + (isLight ? 0.08 : 0.04), 0.06, 0.95))} 0%, ${rgbaStr(bodyRgb, g2Alpha)} 52%, ${rgbaStr(mixRgb(bodyRgb, tintedEnv, clamp(envInfluence * 0.85, 0, 0.5)), clamp(g2Alpha * 1.03, 0.06, 0.95))} 100%)`;
  const g3Bg = isLight ? rgbaStr([15, 23, 42], g3Alpha * 0.55) : rgbaStr([255, 255, 255], g3Alpha);
  const g3BgHover = isLight ? rgbaStr([15, 23, 42], g3HoverAlpha * 0.65) : rgbaStr([255, 255, 255], g3HoverAlpha);

  const g2Shadow = [
    `0 ${Math.round(12 * sh + 2)}px ${Math.round(30 * sh + 6)}px -${Math.round(8 * sh + 2)}px ${shadowAmbient}`,
    `0 ${Math.round(2 * sh + 1)}px ${Math.round(8 * sh + 2)}px -1px ${shadowContact}`,
    `inset 0 1px 0.5px ${rgbaStr([255, 255, 255], topHighlightAlpha * 0.72)}`,
    `inset 0 -0.5px 0.5px ${insetBottom}`,
  ].join(', ');

  const g3Shadow = [
    `0 2px ${Math.round(8 * sh + 2)}px -2px ${rgbaStr(shadowColor, sh * (isLight ? 0.08 : 0.28))}`,
    `inset 0 1px 0.4px ${rgbaStr([255, 255, 255], topHighlightAlpha * 0.42)}`,
  ].join(', ');

  const g1Radius = m.borderRadius;
  const g2Radius = Math.max(10, Math.min(22, Math.round(m.borderRadius * 0.82)));
  const g3Radius = Math.max(8, Math.min(14, Math.round(m.borderRadius * 0.46)));

  // Restrained tactile Apple micro-buttons inside composer
  const btnBg = isLight ? 'rgba(15, 23, 42, 0.048)' : 'rgba(255, 255, 255, 0.072)';
  const btnBgHover = isLight ? 'rgba(15, 23, 42, 0.088)' : 'rgba(255, 255, 255, 0.125)';
  const btnBorder = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.12)';
  const btnFg = isLight ? '#1d1d1f' : '#f5f5f7';

  const sendBg = isLight ? '#1d1d1f' : '#f5f5f7';
  const sendFg = isLight ? '#ffffff' : '#111114';
  const sendRim = isLight ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.92)';

  const textColor = isLight ? '#1d1d1f' : '#f5f5f7';
  const placeholderColor = isLight ? 'rgba(29, 29, 31, 0.44)' : 'rgba(245, 245, 247, 0.42)';

  // Sidebar optical tokens (identical material by default, or scaled by opacityScale / custom radius)
  const sbScale = sb.syncWithComposer !== false ? 1 : clamp((Number(sb.opacityScale) || 100) / 100, 0.4, 1.6);
  const sbAlpha = clamp(baseAlpha * sbScale, 0.04, 0.92);
  const sbRadius = sb.syncWithComposer !== false ? Math.min(24, Math.max(14, Math.round(m.borderRadius * 0.92))) : (Number(sb.borderRadius) || 20);
  const sbTopSheenAlpha = isLight
    ? clamp(topSheenSurfaceAlpha * sbScale, 0.04, 0.94)
    : clamp(sbAlpha + topSheenSurfaceAlpha * 0.9, 0.04, 0.92);
  const sbActiveRowBg = isLight
    ? `linear-gradient(180deg, rgba(255, 255, 255, 0.88) 0%, rgba(244, 246, 250, 0.72) 100%)`
    : `linear-gradient(180deg, rgba(255, 255, 255, ${clamp(0.11 + edgeNorm * 0.06, 0.08, 0.22).toFixed(3)}) 0%, rgba(255, 255, 255, 0.055) 100%)`;
  const sbActiveRowShadow = isLight
    ? `0 6px 16px -6px rgba(15, 23, 42, 0.14), inset 0 1px 0.5px rgba(255, 255, 255, 0.96), inset 0 -0.5px 0.5px rgba(15, 23, 42, 0.06)`
    : `0 6px 18px -6px rgba(0, 0, 0, 0.54), inset 0 1px 0.5px rgba(255, 255, 255, ${clamp(0.18 + edgeNorm * 0.16, 0.10, 0.42).toFixed(3)}), inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.06)`;
  const sbStickyBg = isLight ? 'rgba(246, 247, 250, 0.42)' : 'rgba(255, 255, 255, 0.035)';

  const vars = {
    '--lgc-theme': theme,
    '--lgc-bg-body': rgbaStr(bodyRgb, baseAlpha),
    '--lgc-bg-top-sheen': rgbaStr(
      isLight ? [255, 255, 255] : mixRgb(bodyRgb, [255, 255, 255], 0.24),
      isLight ? topSheenSurfaceAlpha : clamp(baseAlpha + topSheenSurfaceAlpha, 0.02, 0.92),
    ),
    '--lgc-bg-mid-sheen': rgbaStr(bodyRgb, baseAlpha),
    '--lgc-bg-bottom-bounce': rgbaStr(
      mixRgb(bodyRgb, tintedEnv, clamp(envInfluence * 1.15, 0, 0.65)),
      clamp(baseAlpha * 1.04, 0.02, 0.94),
    ),
    '--lgc-env-left': rgbaStr(envLeft, envZoneAlpha),
    '--lgc-env-center': rgbaStr(envCenter, envZoneAlpha * 1.1),
    '--lgc-env-right': rgbaStr(envRight, envZoneAlpha),
    '--lgc-backdrop-filter': backdropFilter,
    '--lgc-blur': `${blurPx}px`,
    '--lgc-saturation': `${satPct}%`,
    '--lgc-outer-hairline': isLight
      ? rgbaStr([15, 23, 42], outerHairlineAlpha)
      : rgbaStr([255, 255, 255], outerHairlineAlpha),
    '--lgc-rim-bright': rgbaStr([255, 255, 255], rimBrightAlpha),
    '--lgc-rim-mid': rgbaStr([255, 255, 255], rimBrightAlpha * 0.28),
    '--lgc-rim-dim': rgbaStr([255, 255, 255], rimBrightAlpha * 0.04),
    '--lgc-caustic-alpha': causticAlpha.toFixed(3),
    '--lgc-ambient-alpha': (ambientNorm * (isLight ? 0.26 : 0.14)).toFixed(3),
    '--lgc-light-angle': `${r.highlightAngle}deg`,
    '--lgc-light-pos': `${r.highlightPosition}%`,
    '--lgc-shadow': [
      `0 ${Math.round(16 * sh + 2)}px ${Math.round(42 * sh + 6)}px -${Math.round(10 * sh + 2)}px ${shadowAmbient}`,
      `0 ${Math.round(3 * sh + 1)}px ${Math.round(10 * sh + 2)}px -1px ${shadowContact}`,
      `inset 0 1px 0.5px ${insetTop}`,
      `inset 0 -0.5px 0.5px ${insetBottom}`,
      `inset 0 0 ${Math.round(20 * ambientNorm + 4)}px ${innerGlow}`,
    ].join(', '),
    '--lgc-shadow-focus': [
      `0 ${Math.round(20 * sh + 4)}px ${Math.round(48 * sh + 10)}px -${Math.round(10 * sh + 2)}px ${shadowAmbient}`,
      `0 0 0 1px ${focusHalo}`,
      `inset 0 1px 0.75px ${rgbaStr([255, 255, 255], clamp(topHighlightAlpha * 1.2, 0.08, 0.98))}`,
      `inset 0 -0.5px 0.5px ${insetBottom}`,
    ].join(', '),
    '--lgc-radius': `${m.borderRadius}px`,
    '--lgc-radius-expanded': `${expandedRadius}px`,
    '--lgc-min-height': `${s.minHeight}px`,
    '--lgc-max-height': `${s.maxHeight}px`,
    '--lgc-min-width': `${s.minWidth}px`,
    '--lgc-max-width': `${s.maxWidth}px`,
    '--lgc-padding-x': `${s.paddingX}px`,
    '--lgc-padding-y': `${s.paddingY}px`,
    '--lgc-font-size': `${s.fontSize}px`,
    '--lgc-send-size': `${s.sendButtonSize}px`,
    '--lgc-bottom-offset': `${s.bottomOffset}px`,
    '--lgc-text-color': textColor,
    '--lgc-placeholder-color': placeholderColor,
    '--lgc-btn-bg': btnBg,
    '--lgc-btn-bg-hover': btnBgHover,
    '--lgc-btn-border': btnBorder,
    '--lgc-btn-fg': btnFg,
    '--lgc-send-bg': sendBg,
    '--lgc-send-fg': sendFg,
    '--lgc-send-rim': sendRim,
    '--lgc-anim-dur': `${animDurMs}ms`,
    '--lgc-anim-micro': `${animMicroMs}ms`,
    '--lgc-anim-fast': `${fastDurMs}ms`,
    '--lgc-anim-panel': `${panelDurMs}ms`,
    '--lgc-ease-apple': 'cubic-bezier(0.22, 1, 0.36, 1)',
    '--lgc-ease-spring': 'cubic-bezier(0.22, 1.08, 0.36, 1)',
    '--lgc-press-scale': perf.reduceMotion ? '1' : '0.965',
    '--lgc-flow-dur': `${flowDurSec}s`,
    // Unified 10 Adjustable Parameter CSS Variables
    '--lgc-param-opacity': `${m.opacity}%`,
    '--lgc-param-blur': `${m.blur}px`,
    '--lgc-param-refraction': `${m.refractionStrength}`,
    '--lgc-param-edge-highlight': `${m.edgeHighlight}`,
    '--lgc-param-border-opacity': `${m.borderOpacity}%`,
    '--lgc-param-inner-light': `${m.innerBrightness}`,
    '--lgc-param-shadow': `${m.shadowIntensity}`,
    '--lgc-param-ambient-light': `${r.ambientLight}`,
    '--lgc-param-saturation': `${m.saturation}%`,
    '--lgc-param-radius': `${m.borderRadius}px`,
    // Tier 1 Glass (Primary Interactive Components)
    '--lgc-g1-opacity': String(g1Alpha),
    '--lgc-g1-blur': `${g1Blur}px`,
    '--lgc-g1-bg': g1Bg,
    '--lgc-g1-backdrop': g1Backdrop,
    '--lgc-g1-border': g1Border,
    '--lgc-g1-rim': rgbaStr([255, 255, 255], rimBrightAlpha),
    '--lgc-g1-radius': `${g1Radius}px`,
    // Tier 2 Glass (Secondary Panels: Sidebar, Stat Cards, Tool Panels, Floating Windows/Popups)
    '--lgc-g2-opacity': String(g2Alpha),
    '--lgc-g2-blur': `${g2Blur}px`,
    '--lgc-g2-bg': g2Bg,
    '--lgc-g2-backdrop': g2Backdrop,
    '--lgc-g2-border': g2Border,
    '--lgc-g2-rim': rgbaStr([255, 255, 255], rimBrightAlpha * 0.72),
    '--lgc-g2-shadow': g2Shadow,
    '--lgc-g2-radius': `${g2Radius}px`,
    // Tier 3 Glass (Standard Interactive Elements: Buttons, Secondary Menus, Toolbar Icons)
    '--lgc-g3-opacity': String(g3Alpha),
    '--lgc-g3-blur': `${g3Blur}px`,
    '--lgc-g3-bg': g3Bg,
    '--lgc-g3-bg-hover': g3BgHover,
    '--lgc-g3-backdrop': g3Backdrop,
    '--lgc-g3-border': g3Border,
    '--lgc-g3-rim': rgbaStr([255, 255, 255], topHighlightAlpha * 0.42),
    '--lgc-g3-shadow': g3Shadow,
    '--lgc-g3-radius': `${g3Radius}px`,
    '--lgc-hover-lift': a.hoverFeedback && !perf.reduceMotion ? `${(-1.8 * animIntensity).toFixed(2)}px` : '0px',
    '--lgc-focus-lift': a.focusAnimation && !perf.reduceMotion ? `${(-2.8 * animIntensity).toFixed(2)}px` : '0px',
    '--lgc-send-scale': a.sendAnimation && !perf.reduceMotion ? (1 - 0.022 * animIntensity).toFixed(4) : '1',
    '--lgc-mouse-glow-alpha': perf.enableMouseLight
      ? clamp(0.06 + edgeNorm * 0.16, 0.03, 0.24).toFixed(3)
      : '0',
    '--lgc-refract-scale': String(refractScale),
    '--lgc-sb-radius': `${sbRadius}px`,
    '--lgc-sb-bg-top': rgbaStr(isLight ? [255, 255, 255] : mixRgb(bodyRgb, [255, 255, 255], 0.18), clamp(g2Alpha + (isLight ? 0.06 : 0.04), 0.06, 0.94)),
    '--lgc-sb-bg-mid': rgbaStr(bodyRgb, g2Alpha),
    '--lgc-sb-bg-bottom': rgbaStr(mixRgb(bodyRgb, tintedEnv, clamp(envInfluence, 0, 0.5)), clamp(g2Alpha * 1.03, 0.06, 0.95)),
    '--lgc-sb-active-row-bg': sbActiveRowBg,
    '--lgc-sb-active-row-shadow': sbActiveRowShadow,
    '--lgc-sb-sticky-bg': sbStickyBg,
    '--lgc-sb-indicator': isLight ? '#1d1d1f' : '#f5f5f7',
  };

  return {
    theme,
    perf,
    refractScale,
    bevelRatio,
    tiers: {
      tier1: { opacity: g1Alpha, blur: g1Blur, saturation: g1Sat, radius: g1Radius },
      tier2: { opacity: g2Alpha, blur: g2Blur, saturation: g2Sat, radius: g2Radius },
      tier3: { opacity: g3Alpha, blur: g3Blur, saturation: g3Sat, radius: g3Radius },
    },
    vars,
    env: {
      avgRgb: envAvg,
      leftRgb: envLeft,
      centerRgb: envCenter,
      rightRgb: envRight,
      luma: typeof rawEnv.luma === 'number' ? rawEnv.luma : relativeLuminance(...envAvg),
      source: rawEnv.source || 'default',
    },
  };
}

// --- module: src/core/glass-styles.mjs ---
// Apple Liquid Glass (Plan A / Glassflow UI) Host Stylesheet Builder.
// Engineered for authentic Antigravity 2.x DOM + serene Apple optical glass aesthetics.
// Single-pass chained backdrop-filter (no broken isolation backdrop-root!), floating dock overlay
// so chat content scrolls genuinely beneath the glass, and zero-neon host coexistence.


function buildHostLiquidGlassCss({ includeCore = true, includeSettings = true, includeGlobal = true } = {}) {
  const C = `[${DOM_IDS.attrComposer}="1"]`;
  const E = `[${DOM_IDS.attrEditor}="1"]`;
  const F = `[${DOM_IDS.attrFooter}="1"]`;
  const S = `[${DOM_IDS.attrSendBtn}="1"]`;
  const A = `[${DOM_IDS.attrAttachBtn}="1"]`;

  let out = '';
  if (includeCore) out += `
/* ==========================================================================
   Apple Liquid Glass Chat Input (Plan A — Architectural Glassflow UI)
   ========================================================================== */

@keyframes agy-lgc-edge-flow {
  0% { transform: translate3d(0%, 0, 0); }
  50% { transform: translate3d(-50%, 0, 0); }
  100% { transform: translate3d(0%, 0, 0); }
}

@keyframes agy-lgc-send-pulse {
  0% { transform: translate3d(0, var(--lgc-focus-lift, -2px), 0) scale(1); }
  42% { transform: translate3d(0, 0px, 0) scale(var(--lgc-send-scale, 0.985)); }
  100% { transform: translate3d(0, 0px, 0) scale(1); }
}

@keyframes agy-lgc-panel-reveal {
  0% {
    opacity: 0;
    transform: translate3d(0, -6px, 0) scale(0.982);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

/* Reduced-Motion Accessibility: global '*' collapse is injected on-demand by ComposerAdapter._syncReducedMotionStyle(true)
   so zero universal '*' bucket selectors penalize Blink RecalcStyle on normal (reduced-motion=off) conversation switches! */

/* Suppress conflicting spinning neon glow borders from third-party skins while active */
html[${DOM_IDS.attrActive}="1"] .ag-composer-glow-canvas,
html[${DOM_IDS.attrActive}="1"] ${C} .ag-cs-prism-rim-cv,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"]::before,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"]::after,
html[${DOM_IDS.attrActive}="1"] ${C}::before,
html[${DOM_IDS.attrActive}="1"] ${C}::after {
  opacity: 0 !important;
  background: none !important;
  box-shadow: none !important;
  border: 0 !important;
  pointer-events: none !important;
}

/* Floating Composer Dock over Antigravity Conversation Stream (enables real behind-glass scroll blur!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  z-index: 28 !important;
  background: transparent !important;
  background-image: none !important;
  padding-bottom: 0 !important;
  pointer-events: none !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > div,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > section,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > form,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-dock="1"] > [data-agy-lgc-width-wrap="1"] {
  pointer-events: auto;
}

html[${DOM_IDS.attrActive}="1"] body #root [data-testid="conversation-view"] [data-testid="autoscroll-viewport"] > [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] body [data-testid="conversation-view"] [data-testid="autoscroll-viewport"] > [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea),
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-scroll-pad="1"]:not([data-agy-lgc-editor="1"]):not([contenteditable="true"]):not(textarea) {
  padding-bottom: calc(var(--lgc-composer-live-h, 108px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) + 56px) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSwitcherTop}="1"] [data-agy-lgc-scroll-pad="1"] {
  padding-top: 46px !important;
}

/* Lift native Scroll-to-Bottom pill cleanly above the floating glass input */
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] button[aria-label*="滚动到底部"],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] button[aria-label*="scroll to bottom" i],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-view"] .agy-scroll-bottom {
  margin-bottom: calc(var(--lgc-composer-live-h, 98px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) - 8px) !important;
}

/* Outer width-constraining wrappers (allows maxWidth 420-1400px to both widen past 768px and narrow!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-width-host="1"] {
  max-width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-width: min(var(--lgc-min-width, 320px), var(--lgc-effective-max-width, 100%)) !important;
  width: 100% !important;
  margin-left: auto !important;
  margin-right: auto !important;
}

/* Neutralize intermediate Antigravity shell wrappers around .surface-composer-card */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox[data-agy-lgc-shell-wrap="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-shell-wrap="1"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border: 0 !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  padding: 0 !important;
}

/* Canonical Floating Apple Liquid Glass Composer Card (includes #id carrier branch to beat #ag-prism-css 1-X-0 specificity!) */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C},
html[${DOM_IDS.attrActive}="1"] body [data-testid="agent-input-box"] ${C},
html[${DOM_IDS.attrActive}="1"] body ${C},
html[${DOM_IDS.attrActive}="1"] ${C} {
  position: relative !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: column !important;
  justify-content: space-between !important;
  width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-width: min(var(--lgc-min-width, 320px), var(--lgc-effective-max-width, 100%)) !important;
  max-width: min(var(--lgc-max-width, 900px), var(--lgc-effective-max-width, 100%)) !important;
  min-height: var(--lgc-min-height, 56px) !important;
  max-height: var(--lgc-max-height, 220px) !important;
  margin-left: auto !important;
  margin-right: auto !important;
  margin-bottom: calc(var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px)) !important;
  padding: var(--lgc-padding-y, 12px) var(--lgc-padding-x, 18px) !important;
  border-radius: var(--lgc-radius, 24px) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-bg-top-sheen, rgba(255, 255, 255, 0.08)) 0%,
      var(--lgc-bg-mid-sheen, rgba(24, 25, 30, 0.34)) 48%,
      var(--lgc-bg-bottom-bounce, rgba(24, 25, 30, 0.40)) 100%
    ),
    linear-gradient(
      90deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, inherit) !important;
  overflow: visible !important;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 320ms cubic-bezier(0.22, 1, 0.36, 1),
    backdrop-filter 320ms cubic-bezier(0.22, 1, 0.36, 1),
    -webkit-backdrop-filter 320ms cubic-bezier(0.22, 1, 0.36, 1),
    min-height var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    width var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    max-width var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    padding var(--lgc-anim-fast, 150ms) ease,
    margin-bottom var(--lgc-anim-fast, 150ms) ease,
    border-radius var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 320ms cubic-bezier(0.22, 1, 0.36, 1),
    transform var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-color 280ms ease !important;
}

/* Smart Underlying-Text Clear Mode: ONLY the composer glides smoothly to ultra-transparent when empty & text is underneath;
   restores immediately to full Liquid Glass as soon as any character/symbol is entered or text scrolls clear! */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="agent-input-box"] ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrTextUnder}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] {
  opacity: 0.14 !important;
  border-color: rgba(255, 255, 255, 0.22) !important;
  box-shadow: 0 2px 10px -6px rgba(0, 0, 0, 0.16) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] > .agy-lgc-light-layer {
  opacity: 0.08 !important;
  transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrTextUnder}="1"] > .agy-lgc-rim-layer {
  opacity: 0.42 !important;
  transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1) !important;
}

/* Crisp 1px Specular Fresnel Bevel Rim (directional silver-pearl highlight, zero neon, GPU-composited flow) */
html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
  contain: strict !important;
  background: none !important;
  opacity: calc(0.86 + var(--lgc-drag-glow, 0) * 0.14) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer::before {
  content: "" !important;
  position: absolute !important;
  left: 0 !important;
  top: -50% !important;
  width: 200% !important;
  height: 200% !important;
  pointer-events: none !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.03)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.42)) 100%
  ) !important;
  transform: translate3d(0%, 0, 0);
}

html[${DOM_IDS.attrActive}="1"][data-agy-lgc-flow="1"]:not([data-agy-lgc-modal-open="1"]) ${C} > .agy-lgc-rim-layer::before {
  will-change: transform !important;
  animation: agy-lgc-edge-flow var(--lgc-flow-dur, 12s) ease-in-out infinite !important;
}

/* Subtle Daylight Diffusion & Pointer Specular Reflection Layer */
html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  overflow: hidden !important;
  contain: strict !important;
  background:
    radial-gradient(
      240px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 20%),
      rgba(255, 255, 255, calc(var(--lgc-mouse-glow-alpha, 0.14) * var(--lgc-mouse-active, 0))) 0%,
      transparent 70%
    ),
    radial-gradient(
      95% 60% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.08)) 0%,
      transparent 66%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} > :not(.agy-lgc-rim-layer):not(.agy-lgc-light-layer):not(.ag-cs-crab) {
  position: relative;
  z-index: 3;
}

html[${DOM_IDS.attrActive}="1"] ${C} form,
html[${DOM_IDS.attrActive}="1"] ${C} [data-testid="composer-input-wrapper"] {
  background: transparent !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

/* Tactile Hover / Focus / Multi-line / Send States */
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}:hover,
html[${DOM_IDS.attrActive}="1"] body ${C}:hover,
html[${DOM_IDS.attrActive}="1"] ${C}:hover {
  transform: translate3d(0, var(--lgc-hover-lift, -1.2px), 0) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}:focus-within,
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}:focus-within,
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrFocused}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}:focus-within {
  transform: translate3d(0, var(--lgc-focus-lift, -2px), 0) !important;
  box-shadow: var(--lgc-shadow-focus) !important;
}

/* Composer Focus: Enhanced Fresnel Edge Specular Highlight */
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrFocused}="1"] > .agy-lgc-rim-layer,
html[${DOM_IDS.attrActive}="1"] ${C}:focus-within > .agy-lgc-rim-layer {
  opacity: 1 !important;
  filter: brightness(1.32) !important;
  transition: opacity var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease), filter var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

/* Unified Tactile Press Feedback (scale down slightly on click across Tier 3 interactive buttons) */
html[${DOM_IDS.attrActive}="1"] ${C} ${A}:active,
html[${DOM_IDS.attrActive}="1"] ${C} ${S}:active,
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] button:active,
html[${DOM_IDS.attrActive}="1"] [data-testid="title-menu-bar-item"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Elastic Sidebar Expand / Collapse Transition (250ms - 400ms panel language) */
html[${DOM_IDS.attrActive}="1"] [data-testid="sidebar-split"] > div:first-child {
  transition: width var(--lgc-anim-panel, 320ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)), opacity var(--lgc-anim-panel, 320ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrMultiline}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrMultiline}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrMultiline}="1"] {
  border-radius: var(--lgc-radius-expanded, 20px) !important;
}

html[${DOM_IDS.attrActive}="1"] body #antigravity\\.agentSidePanelInputBox ${C}[${DOM_IDS.attrSending}="1"],
html[${DOM_IDS.attrActive}="1"] body ${C}[${DOM_IDS.attrSending}="1"],
html[${DOM_IDS.attrActive}="1"] ${C}[${DOM_IDS.attrSending}="1"] {
  animation: agy-lgc-send-pulse var(--lgc-anim-dur, 260ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
}

/* Smart Adaptive Text Editor (textarea & Antigravity role="combobox" contenteditable) */
html[${DOM_IDS.attrActive}="1"] ${C} ${E} {
  font-size: var(--lgc-font-size, 15px) !important;
  line-height: 1.52 !important;
  color: var(--lgc-text-color, inherit) !important;
  background: transparent !important;
  border: 0 !important;
  outline: none !important;
  box-shadow: none !important;
  resize: none !important;
  padding-top: 2px !important;
  padding-bottom: 2px !important;
  max-height: var(--lgc-editor-max-height, 168px) !important;
  transition: height var(--lgc-anim-dur, 220ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
  scrollbar-width: thin !important;
  scrollbar-color: rgba(148, 163, 184, 0.32) transparent !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${E}::placeholder,
html[${DOM_IDS.attrActive}="1"] ${C} ${E} .is-editor-empty::before {
  color: var(--lgc-placeholder-color) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${F} {
  background: transparent !important;
  border-top-color: transparent !important;
}

/* Understated Frosted Micro-Capsules (Attach / Context / Model / Permissions) */
html[${DOM_IDS.attrActive}="1"] ${C} ${A} {
  background: var(--lgc-btn-bg) !important;
  color: var(--lgc-btn-fg) !important;
  border: 1px solid var(--lgc-btn-border) !important;
  border-radius: 999px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    transform var(--lgc-anim-fast, 140ms) cubic-bezier(0.22, 1, 0.36, 1) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${A}:hover {
  background: var(--lgc-btn-bg-hover) !important;
  transform: translateY(-0.5px) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${A}:active {
  transform: scale(0.96) !important;
}

/* Monochrome Tactile Apple Send / Cancel Button */
html[${DOM_IDS.attrActive}="1"] ${C} ${S} {
  min-width: var(--lgc-send-size, 34px) !important;
  width: var(--lgc-send-size, 34px) !important;
  height: var(--lgc-send-size, 34px) !important;
  border-radius: 999px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  background: var(--lgc-send-bg) !important;
  color: var(--lgc-send-fg) !important;
  border: 1px solid var(--lgc-send-rim) !important;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.18), inset 0 1px 0.5px rgba(255, 255, 255, 0.4) !important;
  transition:
    width var(--lgc-anim-fast, 140ms) ease,
    height var(--lgc-anim-fast, 140ms) ease,
    transform var(--lgc-anim-fast, 140ms) cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${S}:hover:not(:disabled) {
  transform: scale(1.04) !important;
}

html[${DOM_IDS.attrActive}="1"] ${C} ${S}:active:not(:disabled) {
  transform: scale(0.94) !important;
}

@media (max-width: 640px) {
  html[${DOM_IDS.attrActive}="1"] ${C} {
    padding: max(8px, calc(var(--lgc-padding-y, 12px) - 3px)) max(12px, calc(var(--lgc-padding-x, 18px) - 4px)) !important;
    margin-bottom: max(8px, calc(var(--lgc-bottom-offset, 18px) - 6px)) !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[${DOM_IDS.attrActive}="1"] ${C},
  html[${DOM_IDS.attrActive}="1"] ${C} > .agy-lgc-rim-layer,
  html[${DOM_IDS.attrActive}="1"] ${C} ${E},
  html[${DOM_IDS.attrActive}="1"] ${C} ${S},
  html[${DOM_IDS.attrActive}="1"] ${C} ${A} {
    animation: none !important;
    transition-duration: 0.01ms !important;
  }
}

/* ==========================================================================
   Apple Liquid Glass Left Sidebar (Unified Same-Style Optical Panel & Rows)
   ========================================================================== */

/* Subtle ambient depth behind floating sidebar so rim & translucency read crisply */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="1"] [data-testid="sidebar-split"] {
  background-image: radial-gradient(45% 55% at 10% 35%, rgba(255, 255, 255, 0.03), transparent 70%) !important;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarShell}="1"],
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarShell}="1"] > div {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
}

/* Main Left Sidebar Floating Liquid Glass Card (same material, blur, refraction & rim as Composer) */
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"],
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] {
  position: relative !important;
  box-sizing: border-box !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-sb-bg-top, var(--lgc-bg-top-sheen)) 0%,
      var(--lgc-sb-bg-mid, var(--lgc-bg-mid-sheen)) 45%,
      var(--lgc-sb-bg-bottom, var(--lgc-bg-bottom-bounce)) 100%
    ),
    linear-gradient(
      180deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(28px) saturate(150%)) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, inherit) !important;
  overflow: hidden !important;
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  transition:
    margin var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-radius var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow var(--lgc-anim-dur, 240ms) cubic-bezier(0.22, 1, 0.36, 1),
    border-color var(--lgc-anim-fast, 150ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="1"] [${DOM_IDS.attrSidebarPanel}="1"] {
  margin: 6px 4px 10px 8px !important;
  width: calc(100% - 12px) !important;
  height: calc(100% - 16px) !important;
  border-radius: var(--lgc-sb-radius, 20px) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarFloating}="0"] [${DOM_IDS.attrSidebarPanel}="1"] {
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  border-radius: 0 var(--lgc-sb-radius, 18px) var(--lgc-sb-radius, 18px) 0 !important;
}

/* Shared Specular Fresnel Rim & Cursor Sheen inside Left Sidebar */
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  contain: strict !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.03)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.42)) 100%
  ) !important;
  opacity: calc(0.86 + var(--lgc-drag-glow, 0) * 0.14) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  overflow: hidden !important;
  contain: strict !important;
  background:
    radial-gradient(
      260px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 18%),
      rgba(255, 255, 255, calc((var(--lgc-mouse-glow-alpha, 0.14) + var(--lgc-drag-glow, 0) * 0.14) * var(--lgc-mouse-active, 0))) 0%,
      transparent 72%
    ),
    radial-gradient(
      110% 42% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.08)) 0%,
      transparent 68%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > :not(.agy-lgc-rim-layer):not(.agy-lgc-light-layer) {
  position: relative;
  z-index: 3;
}

/* Delicate optical hairline dividers inside sidebar */
html[${DOM_IDS.attrActive}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .h-px {
  background: linear-gradient(90deg, transparent 0%, var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) 50%, transparent 100%) !important;
  opacity: 0.75 !important;
}

/* Top bar icon buttons & section mini action buttons */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-toggle"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-search-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-add-project-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="customize-sidebar-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:first-child button {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease, transform var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-toggle"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-search-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="sidebar-add-project-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="customize-sidebar-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:first-child button:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
}

/* Primary Sidebar Navigation Rows (新建会话 / 自动化 / 插件 / 详细上下文) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarNav}="1"] > a,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > a,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > button {
  border-radius: 12px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    border-color var(--lgc-anim-fast, 140ms) ease,
    box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarNav}="1"] > a:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > a:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarNav}="1"] > div > button:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.18), 0 3px 10px -4px rgba(0, 0, 0, 0.25) !important;
  transform: translateY(-0.5px) !important;
}

/* Shortcut Keycap Badge (Ctrl+N) inside 新建会话 */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [data-testid="new-conversation-button"] kbd,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [data-testid="new-conversation-button"] span:last-child:not(:first-child) {
  background: var(--lgc-btn-bg) !important;
  border: 1px solid var(--lgc-btn-border) !important;
  border-radius: 7px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
}

/* Sticky Section Headers (空闲 / 正在运行) — defeat obsidian-prism .agy-shell .bg-sidebar specificity & apply Liquid Glass */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .bg-sidebar,
html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="section-header"] > div,
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarList}="1"] .bg-sidebar,
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-sidebar-section-drop-id] {
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="section-header"]:not([data-sidebar-section-drop-id] *),
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="section-header"]:not([data-sidebar-section-drop-id] *),
html[${DOM_IDS.attrActive}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-sidebar-section-drop-id] {
  background-color: transparent !important;
  background-image: linear-gradient(
    180deg,
    var(--lgc-bg-top-sheen, rgba(255, 255, 255, 0.08)) 0%,
    var(--lgc-sb-sticky-bg, rgba(255, 255, 255, 0.04)) 100%
  ) !important;
  -webkit-backdrop-filter: blur(18px) saturate(150%) !important;
  backdrop-filter: blur(18px) saturate(150%) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.16), 0 4px 12px -6px rgba(0, 0, 0, 0.35) !important;
  margin-bottom: 4px !important;
}

/* Conversation Rows & Collapse Button ("收起") — Identical Liquid Glass Capsules */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row {
  border-radius: 11px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 140ms) ease,
    border-color var(--lgc-anim-fast, 140ms) ease,
    box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row:hover {
  background: var(--lgc-btn-bg) !important;
  border-color: var(--lgc-btn-border) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14) !important;
}

/* Active Selected Conversation Row — Monochrome Apple Liquid Glass Pill (kills both ::before and idle ::after blue bars!) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"].bg-background {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.16)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  -webkit-backdrop-filter: blur(14px) saturate(145%) !important;
  backdrop-filter: blur(14px) saturate(145%) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row[data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::after,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"]::after {
  content: none !important;
  display: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row[data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"]::before {
  content: "" !important;
  display: block !important;
  position: absolute !important;
  inset: 6px auto 6px 4px !important;
  width: 2.5px !important;
  border-radius: 999px !important;
  background: var(--lgc-sb-indicator, #f5f5f7) !important;
  background-image: none !important;
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.25) !important;
  opacity: 0.85 !important;
  pointer-events: none !important;
}

/* Drag-Stretch Tactile Items (Left Sidebar Tasks, Nav Items & Top-Left Menu Capsule) */
html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-drag-item="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-drag-item="1"] {
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  backface-visibility: hidden !important;
  contain: layout style !important;
  transition-property: background, background-color, border-color, box-shadow, opacity !important;
  touch-action: none;
}

html[${DOM_IDS.attrActive}="1"] body [data-agy-lgc-drag-item="1"][data-agy-lgc-dragging="1"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-drag-item="1"][data-agy-lgc-dragging="1"] {
  will-change: transform !important;
  position: relative !important;
  z-index: 24 !important;
  background-color: transparent !important;
  background-image:
    radial-gradient(
      180px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 50%),
      rgba(255, 255, 255, calc(0.16 + var(--lgc-drag-glow, 0) * 0.14)) 0%,
      transparent 72%
    ),
    var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-rim-bright, rgba(255, 255, 255, 0.38)) !important;
  box-shadow:
    0 10px 26px -8px rgba(0, 0, 0, 0.56),
    inset 0 1px 0.8px rgba(255, 255, 255, 0.42) !important;
}

/* ==========================================================================
   Right-Center Vertical Menu Bar Floating Liquid Glass Capsule
   (Antigravity / 工作区 / 视图 / 窗口) + Top-Left Tri-Switch Fill
   ========================================================================== */
/* Elevate top titlebar row above left glass sidebar AND conversation header tabs so menu popups are NEVER occluded! */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-titlebar-row="1"] {
  position: relative !important;
  z-index: 9000 !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] {
  position: relative !important;
  z-index: 9000 !important;
  padding-left: 11px !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border-bottom: 0 !important;
  box-shadow: none !important;
}

/* Each menu item wrapper docked vertically along right-center edge (zero React reparenting!) */
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] {
  position: fixed !important;
  z-index: 9020 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 28px !important;
  margin: 0 !important;
  padding: 0 !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"][data-agy-lgc-slot-open="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"]:focus-within {
  z-index: 9120 !important;
}

/* Menu Bar Dropdown Popups & Submenus — Tier 2 Liquid Glass Material, opens cleanly to the LEFT of the right-center capsule */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] > div.surface-opaque,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > [data-agy-lgc-menubar-slot="1"] > div.bg-sidebar {
  writing-mode: horizontal-tb !important;
  left: auto !important;
  right: calc(100% + 12px) !important;
  top: 0 !important;
  bottom: auto !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(140%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(140%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  padding: 6px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  overflow: visible !important;
  transform-origin: top right !important;
  animation: agy-lgc-panel-reveal var(--lgc-anim-panel, 300ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque {
  box-shadow: var(--lgc-g2-shadow) !important;
}

/* Tier 3 Glass Secondary Menu Items inside Dropdown Popups */
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button {
  border-radius: var(--lgc-g3-radius, 9px) !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

/* ==========================================================================
   Global Portal Dropdown Menus (Three-Dot More Actions, Submenus, Context Menus)
   Tier 2 Liquid Glass Surface + Tier 3 Interactive Menu Items
   High specificity beats dark-box overrides cleanly across all portals & submenus
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"][data-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="listbox"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="listbox"].agy-overlay,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="presentation"].agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .om-st-more-menu,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .ag-cs-nav-outline-popover {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  padding: 5px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"].agy-overlay::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="menu"]::before,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="presentation"].agy-overlay.surface-glass::before {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  opacity: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"] {
  border-radius: var(--lgc-g3-radius, 9px) !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background-color: transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemcheckbox"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitemradio"][data-highlighted],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"][data-highlighted] {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="menuitem"]:active,
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="listbox"] [role="option"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] [role="separator"],
html[${DOM_IDS.attrActive}="1"] body [data-base-ui-portal] [role="menu"] hr {
  background-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

/* ==========================================================================
   Stabilize Conversation Outline Trigger (☰ 提问导航) — Fixed, Unoccluded, Consistent
   Prevents drifting or occlusion by headers/tabs/messages when switching conversations
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-conv-nav-wrap="1"],
html[${DOM_IDS.attrActive}="1"] [data-testid="conversation-navigator"] {
  z-index: 55 !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger {
  position: fixed !important;
  left: var(--lgc-outline-left, 268px) !important;
  top: var(--lgc-outline-top, 118px) !important;
  right: auto !important;
  bottom: auto !important;
  z-index: 62 !important;
  visibility: visible !important;
  opacity: 1 !important;
  width: 28px !important;
  height: 28px !important;
  border-radius: 10px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  pointer-events: auto !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(10px) saturate(125%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(10px) saturate(125%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transform: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

html[${DOM_IDS.attrActive}="1"] button.ag-cs-nav-outline-trigger:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] .ag-cs-nav-outline-popover {
  z-index: 65 !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button:hover,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] button:active,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .relative > div.surface-opaque button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* ==========================================================================
   Unified Liquid Glass Navigation System (Center Page Nav & Right Toolbar)
   Preserves 100% of native Antigravity controls (zero hidden/merged buttons)
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-header="1"] {
  padding-left: 8px !important;
  padding-right: 10px !important;
  gap: 10px !important;
}

/* Center Page Navigation: Unified Typography, Icon Scale & Tier 3 Active/Hover Capsule */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] {
  font-size: 13px !important;
  font-weight: 540 !important;
  letter-spacing: -0.01em !important;
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] {
  padding: 3px 10px !important;
  border-radius: 999px !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.09)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(12px) saturate(125%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(12px) saturate(125%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  transition: background var(--lgc-anim-fast, 165ms) ease, border-color var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] span,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] a,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] li,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"] ol {
  color: var(--lgc-text-color, #f5f5f7) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] nav[aria-label="Breadcrumb"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.09)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] svg {
  width: 15px !important;
  height: 15px !important;
  flex-shrink: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] a,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] button,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [role="tab"] {
  font-size: 13px !important;
  border-radius: 999px !important;
  transition: background var(--lgc-anim-fast, 165ms) ease, color var(--lgc-anim-fast, 165ms) ease, transform var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [aria-current="page"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-center="1"] [aria-selected="true"] {
  color: var(--lgc-text-color, #f5f5f7) !important;
  font-weight: 600 !important;
}

/* Right Toolbar: Unified Icon Sizes, Spacing & Tactile Click */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"]:not([data-agy-lgc-ctb="1"]) {
  display: inline-flex !important;
  align-items: center !important;
  gap: 5px !important;
  height: 34px !important;
  padding: 0 10px !important;
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.03)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.08)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(8px) saturate(120%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(8px) saturate(120%)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

/* ==========================================================================
   Liquid Glass Collapsible Toolbar + Runway Reveal (Two-Layer Linear Sync)
   LAYER 1: .agy-lgc-ctb-runway -> Tier 1 (G1) Liquid Glass Runway
   LAYER 2: Native toolbar items -> Tier 3 (G3) Lightweight Interactive Items
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"] {
  position: relative !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 5px !important;
  height: 36px !important;
  max-height: 36px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-left: 10px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  overflow: visible !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsed"] {
  pointer-events: none !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanded"] {
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"][data-agy-lgc-ctb="1"][data-agy-lgc-ctb-compact="1"] {
  gap: 3px !important;
}

/* LAYER 1: Tier 1 Liquid Glass Runway (anchored on right, rolls left linearly at T=0ms) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway {
  position: absolute !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  height: 34px !important;
  border-radius: 999px !important;
  pointer-events: none !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
  z-index: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  background: var(--lgc-g1-bg) !important;
  border: 1px solid var(--lgc-g1-border) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop) !important;
  backdrop-filter: var(--lgc-g1-backdrop) !important;
  box-shadow:
    var(--lgc-g1-shadow),
    inset 0 1px 0.5px var(--lgc-g1-rim, rgba(255, 255, 255, 0.36)) !important;
  contain: layout style !important;
  transition: border-color var(--lgc-anim-fast, 165ms) ease, filter var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanding"] > .agy-lgc-ctb-runway,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsing"] > .agy-lgc-ctb-runway {
  will-change: width !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway::before {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  background: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.20) 0%,
    rgba(255, 255, 255, 0.04) 40%,
    transparent 70%
  ) !important;
  opacity: 0.72 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > .agy-lgc-ctb-runway::after {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  background: linear-gradient(
    155deg,
    var(--lgc-g1-rim, rgba(255, 255, 255, 0.44)) 0%,
    rgba(255, 255, 255, 0.08) 46%,
    var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  -webkit-mask-composite: xor !important;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  mask-composite: exclude !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"]:hover > .agy-lgc-ctb-runway {
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.44)) !important;
  filter: brightness(1.04) !important;
}

/* Compact Right-Anchor Chevron Toggle Button */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle {
  position: relative !important;
  z-index: 6 !important;
  flex: 0 0 auto !important;
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  margin: 0 0 0 2px !important;
  padding: 0 !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  box-shadow: none !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  outline: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle .agy-lgc-ctb-chevron {
  width: 14px !important;
  height: 14px !important;
  display: block !important;
  transform: rotate(0deg) !important;
  transition: transform 220ms var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle.is-expanded .agy-lgc-ctb-chevron {
  transform: rotate(180deg) !important;
}

html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-agy-lgc-ctb="1"] > button.agy-lgc-ctb-toggle .agy-lgc-ctb-chevron {
  transition: none !important;
}

/* LAYER 2: Native Toolbar Items rolling linearly inside the Tier-1 Runway */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]):not(style):not(script) {
  position: relative !important;
  z-index: 2 !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="expanding"] > :not([data-agy-lgc-ctb-own]):not(style):not(script),
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"][data-agy-lgc-ctb-state="collapsing"] > :not([data-agy-lgc-ctb-own]):not(style):not(script) {
  will-change: transform, clip-path !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) button,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) [role="button"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) [data-testid="app-update-button"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-ctb="1"] > :not([data-agy-lgc-ctb-own]) #ag-om-main-capsule-host {
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
}

/* Keep native aux-sidebar toggle outside toolbar clean (no opaque dark box cutout) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-aux-wrap="1"] {
  background: transparent !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"] {
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.025)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.08)) !important;
  -webkit-backdrop-filter: var(--lgc-g3-backdrop, blur(6px) saturate(118%)) !important;
  backdrop-filter: var(--lgc-g3-backdrop, blur(6px) saturate(118%)) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-testid="toggle-aux-sidebar"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Sub-group visual rhythm inside Right Toolbar */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] > div:not(.agy-lgc-ctb-runway) {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
}

/* Uniform Icon Button Sizing (28x28px), Lightweight Tier 3 Glass Hover & Tactile Click Scale */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle) {
  min-width: 28px !important;
  height: 28px !important;
  border-radius: 999px !important;
  background: transparent !important;
  border: 1px solid transparent !important;
  box-shadow: none !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle) svg {
  width: 15px !important;
  height: 15px !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:not([data-testid="open-editor-empty"]):not([data-testid="app-update-button"]):not(.agy-lgc-ctb-toggle):hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] button:active,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [role="button"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Primary / Important Actions in Right Toolbar ("打开 IDE", "重启以更新 →") — Clear Visual Hierarchy */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="open-editor-empty"],
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="app-update-button"] {
  height: 26px !important;
  padding: 0 11px !important;
  border-radius: 999px !important;
  font-size: 12px !important;
  font-weight: 560 !important;
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.13)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  box-shadow: inset 0 1px 0.5px var(--lgc-g2-rim, rgba(255, 255, 255, 0.32)), 0 2px 8px -2px rgba(0, 0, 0, 0.28) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="open-editor-empty"]:hover,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-nav-toolbar="1"] [data-testid="app-update-button"]:hover {
  background: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] hr,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] [data-browser-occluder="true"] .border-b {
  border-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
  margin: 4px 6px !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill {
  position: fixed !important;
  z-index: 9010 !important;
  pointer-events: auto !important;
  -webkit-app-region: no-drag !important;
  app-region: no-drag !important;
  cursor: grab !important;
  border-radius: 999px !important;
  border: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.16)) !important;
  background-color: transparent !important;
  background-image:
    linear-gradient(
      180deg,
      var(--lgc-sb-bg-top, rgba(255, 255, 255, 0.12)) 0%,
      var(--lgc-sb-bg-mid, rgba(24, 25, 30, 0.36)) 48%,
      var(--lgc-sb-bg-bottom, rgba(24, 25, 30, 0.42)) 100%
    ),
    linear-gradient(
      180deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-backdrop-filter, blur(24px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-backdrop-filter, blur(24px) saturate(150%)) !important;
  box-shadow:
    0 8px 24px -6px rgba(0, 0, 0, 0.48),
    0 2px 6px rgba(0, 0, 0, 0.24),
    inset 0 1px 0.5px rgba(255, 255, 255, 0.30),
    inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.10) !important;
  overflow: hidden !important;
  transform: var(--lgc-drag-transform, none) !important;
  transform-origin: center center !important;
  contain: layout style !important;
  transition: top 160ms ease, height 160ms ease, box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill:active {
  cursor: grabbing !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  z-index: 2 !important;
  background: linear-gradient(
    var(--lgc-drag-light-angle, var(--lgc-light-angle, 135deg)),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.62)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.48)) 100%
  ) !important;
  opacity: calc(0.85 + var(--lgc-drag-glow, 0) * 0.15) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] > .agy-lgc-menubar-pill > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background:
    radial-gradient(
      140px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 35%),
      rgba(255, 255, 255, calc((0.12 + var(--lgc-drag-glow, 0) * 0.18) * var(--lgc-mouse-active, 0))) 0%,
      transparent 72%
    ),
    radial-gradient(
      100% 65% at 50% 0%,
      rgba(255, 255, 255, var(--lgc-ambient-alpha, 0.10)) 0%,
      transparent 70%
    ) !important;
}

html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"] #ag-theme-tri-switch-host {
  margin-left: 0 !important;
  position: relative !important;
  z-index: 3 !important;
}

/* Vertical menu bar items inside the right-center Liquid Glass Capsule */
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"] {
  writing-mode: vertical-rl !important;
  text-orientation: mixed !important;
  width: 28px !important;
  min-width: 28px !important;
  height: auto !important;
  min-height: 36px !important;
  padding: 7px 3px !important;
  font-size: 12px !important;
  line-height: 1 !important;
  letter-spacing: 0.04em !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  white-space: nowrap !important;
  border-radius: 999px !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease, box-shadow var(--lgc-anim-fast, 140ms) ease !important;
}

/* Top-Left 5-Icon Cluster Aligned Precisely with Floating Glass Sidebar Task List Below */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] {
  left: var(--lgc-sb-topbar-left, 17px) !important;
  top: var(--lgc-sb-topbar-top, 12px) !important;
  width: var(--lgc-sb-topbar-width, 226px) !important;
  height: 28px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div {
  width: 100% !important;
  padding: 0 2px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 0 !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div > div,
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] > div > div > div {
  display: contents !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button {
  width: 28px !important;
  min-width: 28px !important;
  height: 28px !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 999px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  flex: 0 0 28px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-sb-topbar="1"] [data-testid="app-icon-new-conversation-button"] svg {
  width: 18px !important;
  height: 18px !important;
}

html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"] body .agy-shell [data-testid="title-menu-bar-item"][data-popup-open],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar-item"][data-popup-open] {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.24) !important;
}

  /* Bottom Collapse ("收起") & Utility Buttons inside Sidebar */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarList}="1"] button:not([data-testid="sidebar-add-project-button"]):not([data-testid="customize-sidebar-button"]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child a {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition: background var(--lgc-anim-fast, 140ms) ease, border-color var(--lgc-anim-fast, 140ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarList}="1"] button:not([data-testid="sidebar-add-project-button"]):not([data-testid="customize-sidebar-button"]):hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarRows}="1"] [${DOM_IDS.attrSidebarPanel}="1"] > div:last-child a:hover {
  background: var(--lgc-btn-bg-hover) !important;
  border-color: var(--lgc-btn-border) !important;
}

/* ==========================================================================
   Native Liquid Glass Sliding Capsule Lens (Left Taskbar & Top-Left Menu Bar)
   ========================================================================== */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] {
  position: relative !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] [data-testid="conversation-row-sidebar"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [${DOM_IDS.attrSidebarList}="1"] .agy-sidebar-row {
  position: relative !important;
  z-index: 3 !important;
  touch-action: pan-y;
}

/* When Native Sliding Lens is active, let the physical gliding glass lens be the sole active capsule (zero double-border!) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body .agy-shell [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"][data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] .agy-sidebar-row[data-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] body [${DOM_IDS.attrSidebarPanel}="1"] [data-testid="conversation-row-sidebar"].bg-background {
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] [data-testid="conversation-row-sidebar"][data-agy-lgc-lens-target="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrSidebarLens}="1"] .agy-sidebar-row[data-agy-lgc-lens-target="1"] {
  color: var(--lgc-text-color, #ffffff) !important;
  border-color: rgba(255, 255, 255, 0.22) !important;
}

/* Neutralize static hover pill on menu items when Menubar Liquid Lens glides across them */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body .agy-shell [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body .agy-shell [data-testid="title-menu-bar-item"][data-popup-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body [data-testid="title-menu-bar-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] body [data-testid="title-menu-bar-item"][data-popup-open] {
  background: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrMenubarLens}="1"] [data-testid="title-menu-bar-item"][data-agy-lgc-lens-target="1"] {
  color: var(--lgc-text-color, #ffffff) !important;
}

/* Sliding Liquid Glass Lens Element (shared by Left Taskbar & Top-Left Menu Bar) */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  pointer-events: none !important;
  z-index: 2 !important;
  border-radius: 11px !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  transform-origin: center center !important;
  backface-visibility: hidden !important;
  contain: layout style !important;
}

/* Shadow-DOM Host wrapper for Native Liquid Lens: zero Light-DOM style mutations during 165Hz spring glide */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-agy-lgc-shadow-lens="1"] {
  inset: 0 !important;
  width: auto !important;
  height: auto !important;
  border-radius: 0 !important;
  background: none !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  overflow: visible !important;
  contain: layout style !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-axis="horizontal"] {
  border-radius: 999px !important;
  z-index: 2 !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens[data-dragging="1"] {
  will-change: transform, width, height !important;
  box-shadow:
    0 12px 28px -8px rgba(0, 0, 0, 0.56),
    inset 0 1.2px 1px rgba(255, 255, 255, 0.52),
    inset 0 -0.5px 0.6px rgba(255, 255, 255, 0.14) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] .agy-lgc-native-lens[data-dragging="1"] {
  box-shadow:
    0 10px 24px -8px rgba(15, 23, 42, 0.22),
    inset 0 1.2px 1px #ffffff !important;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens-rim {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  background: linear-gradient(
    var(--lgc-lens-angle, 135deg),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.66)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) 28%,
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 55%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.18)) 85%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.52)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-lens-spot {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  background: radial-gradient(
    130px circle at var(--lgc-lens-spot-x, 50%) var(--lgc-lens-spot-y, 30%),
    rgba(255, 255, 255, var(--lgc-lens-spot-alpha, 0.16)) 0%,
    transparent 70%
  ) !important;
}

/* Adjacent Capsule Liquid Fusion Bridge */
html[${DOM_IDS.attrActive}="1"] .agy-lgc-native-bridge {
  position: absolute !important;
  top: 0 !important;
  left: 0 !important;
  pointer-events: none !important;
  z-index: 1 !important;
  border-radius: 999px !important;
  opacity: 0;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.05) 70%, transparent 100%) !important;
  filter: blur(5px) !important;
  contain: layout style !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] .agy-lgc-native-bridge {
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.72) 0%, rgba(15, 23, 42, 0.08) 70%, transparent 100%) !important;
}

/* ==========================================================================
   Antigravity Settings Modal — Unified 3-Tier Liquid Glass & Animation System
   Tier 1 (G1): Outer Floating Settings Sheet, Active Sliding Nav Lens,
                Active Segmented Pill, Selected Mode Radio Card, Focused Inputs
   Tier 2 (G2): Settings Sidebar Rail, Setting Group Cards (.agy-card),
                Floating Select Popups & Nested Dialogs
   Tier 3 (G3): Regular Buttons, Select Triggers, Segmented Track Wells,
                Unselected Radios, Inactive Nav Items, Idle Inputs, Keycaps
   ========================================================================== */

/* Keep right-center vertical menubar safely beneath open Settings modal backdrop (scoped directly to titlebar nodes — zero <html> churn!) */
html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-titlebar-row="1"][data-agy-lgc-settings-open="1"],
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"][data-agy-lgc-settings-open="1"] > .agy-lgc-menubar-pill {
  z-index: 4900 !important;
}
html[${DOM_IDS.attrActive}="1"] body [data-testid="title-menu-bar"][data-agy-lgc-settings-open="1"] > [data-agy-lgc-menubar-slot="1"] {
  z-index: 4910 !important;
}

@keyframes agy-lgc-settings-backdrop-in {
  0% { opacity: 0; }
  100% { opacity: 1; }
}

@keyframes agy-lgc-settings-modal-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.968);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-settings-pane-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes agy-lgc-settings-pane-in-b {
  0% {
    opacity: 0;
    transform: translate3d(0, 8px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes agy-lgc-settings-card-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.992);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-settings-card-in-b {
  0% {
    opacity: 0;
    transform: translate3d(0, 10px, 0) scale(0.992);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
`;
  if (includeSettings) out += `
/* Soft Atmospheric Backdrop Scrim (lets live wallpaper / app glow subtly behind glass sheet) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-agy-lgc-settings-backdrop="1"] {
  background-color: rgba(6, 7, 11, 0.34) !important;
  -webkit-backdrop-filter: blur(6px) saturate(118%) !important;
  backdrop-filter: blur(6px) saturate(118%) !important;
  animation: agy-lgc-settings-backdrop-in var(--lgc-anim-panel, 300ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body [data-base-ui-portal] [data-agy-lgc-settings-backdrop="1"] {
  background-color: rgba(15, 23, 42, 0.16) !important;
}

/* TIER 1 (G1): Floating Settings Window Container (SVG dynamic refraction + Fresnel rim + dynamic ambient light) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="dialog"].agy-dialog.settings-modal-container,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .agy-dialog.settings-modal-container {
  position: relative !important;
  background-color: transparent !important;
  background-image:
    var(--lgc-g1-bg),
    linear-gradient(
      125deg,
      var(--lgc-env-left, transparent) 0%,
      var(--lgc-env-center, transparent) 50%,
      var(--lgc-env-right, transparent) 100%
    ) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(150%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  border-radius: var(--lgc-g1-radius, 22px) !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  overflow: hidden !important;
  isolation: isolate !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-panel, 320ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Strip opaque Obsidian/Host pseudo-overlays on Settings Dialog */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .agy-dialog.settings-modal-container::before {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  opacity: 0 !important;
}

/* Optical Specular Rim & Dynamic Pointer Light inside Settings Modal (leaf containment prevents 1000+ child recalcs!) */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-light-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  pointer-events: none !important;
  contain: strict !important;
  z-index: 1 !important;
  background:
    radial-gradient(
      420px circle at var(--lgc-mouse-x, 50%) var(--lgc-mouse-y, 20%),
      rgba(255, 255, 255, calc(var(--lgc-mouse-glow-alpha, 0.10) * var(--lgc-mouse-active, 0) * 0.72)) 0%,
      transparent 70%
    ),
    radial-gradient(
      95% 45% at 50% 0%,
      rgba(255, 255, 255, calc(var(--lgc-ambient-alpha, 0.10) * 0.75)) 0%,
      transparent 72%
    ) !important;
}

/* When light layer renders via Shadow DOM inner node, suppress outer background to prevent double-paint while keeping 0 Light DOM mutations on hover */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-light-layer[data-agy-lgc-shadow-light="1"] {
  background: none !important;
}

html[${DOM_IDS.attrActive}="1"] .settings-modal-container > .agy-lgc-rim-layer {
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  pointer-events: none !important;
  contain: strict !important;
  z-index: 40 !important;
  background: linear-gradient(
    var(--lgc-light-angle, 135deg),
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.56)) 0%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.16)) var(--lgc-light-pos, 24%),
    var(--lgc-rim-dim, rgba(255, 255, 255, 0.04)) 56%,
    var(--lgc-rim-mid, rgba(255, 255, 255, 0.14)) 86%,
    var(--lgc-rim-bright, rgba(255, 255, 255, 0.44)) 100%
  ) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  -webkit-mask-composite: xor !important;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  mask-composite: exclude !important;
}

/* Keep modal content cleanly above the ambient light layer without disturbing absolute Close button */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container > :not(.agy-lgc-light-layer):not(.agy-lgc-rim-layer):not(.absolute):not(button) {
  position: relative;
  z-index: 2;
}

/* Transparent Pass-Through Canvas inside Settings so Tier-1 backdrop shines cleanly */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .bg-background,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-canvas="1"] {
  background-color: transparent !important;
  background-image: none !important;
}

/* TIER 1 Floating Circular Close Capsule inside Settings (locale-agnostic: works for "Close", "关闭", etc.) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"] {
  position: absolute !important;
  top: 14px !important;
  right: 14px !important;
  z-index: 45 !important;
  border-radius: 999px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.14)) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  box-shadow: var(--lgc-g3-shadow), inset 0 1px 0.5px var(--lgc-g1-rim, rgba(255, 255, 255, 0.36)) !important;
  transform: scale(1.06) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.agy-button-icon-lg:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button.absolute:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container > button[aria-label="Close"]:active {
  transform: scale(var(--lgc-press-scale, 0.94)) !important;
}

/* Strip opaque dark wrapper divs behind Settings sidebar so real blurred wallpaper shines through! */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-sb-wrap="1"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}

/* TIER 2 (G2): Settings Left Navigation Sidebar — Translucent Smoked Liquid Glass Rail
   Visibly transmits live blurred wallpaper while preserving crisp Tier-2 vs Tier-1 split-pane contrast against the right pane */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-testid="settings-sidebar"] {
  contain: layout paint style !important;
  background-color: transparent !important;
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.065) 0%,
    rgba(14, 16, 22, 0.24) 46%,
    rgba(10, 12, 18, 0.32) 100%
  ) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(17px) saturate(140%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(17px) saturate(140%)) !important;
  border-right: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  box-shadow:
    inset -1px 0 0 rgba(255, 255, 255, 0.09),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.22) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}="light"] body :is(#agy-lgc-sp, .settings-modal-container) [data-testid="settings-sidebar"] {
  background-image: linear-gradient(
    180deg,
    rgba(255, 255, 255, 0.50) 0%,
    rgba(235, 240, 248, 0.36) 100%
  ) !important;
  box-shadow:
    inset -1px 0 0 rgba(255, 255, 255, 0.72),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.90) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] > div:last-child {
  border-top-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

/* Settings Nav List holding Draggable Vertical Liquid Lens */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"] {
  position: relative !important;
}

/* TIER 3 (G3): Inactive Settings Sidebar Nav Items (including host-injected custom Settings tabs) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"] {
  position: relative !important;
  z-index: 3 !important;
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  background-color: transparent !important;
  background-image: none !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"]:not(.bg-sidebar-secondary):hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"][data-active="false"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.08)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[data-testid^="settings-nav-item-"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] button[id^="ag-cm-host-settings-"]:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* When Settings Nav Liquid Lens is active, let the physical gliding Tier-1 lens render the sole active capsule in the upper list */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-settings-lens="1"] button[data-testid^="settings-nav-item-"].bg-sidebar-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-settings-lens="1"] button[id^="ag-cm-host-settings-"][data-active="true"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  border-color: transparent !important;
  box-shadow: none !important;
  font-weight: 560 !important;
}

/* Fallback / Footer Account Active Item (outside scrollable upper lens track) -> Matching Tier-1 Active Glass Capsule */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-testid="settings-sidebar"] > div:last-child button[data-testid^="settings-nav-item-"].bg-sidebar-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-nav-list="1"]:not([data-agy-lgc-settings-lens="1"]) button[data-testid^="settings-nav-item-"].bg-sidebar-secondary {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  font-weight: 560 !important;
}

/* Hide upper nav lens smoothly when bottom Account tab is active */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-lens-hidden="1"] > .agy-lgc-native-lens,
html[${DOM_IDS.attrActive}="1"] .settings-modal-container [data-agy-lgc-settings-nav-list="1"][data-agy-lgc-lens-hidden="1"] > .agy-lgc-native-bridge {
  opacity: 0 !important;
  transition: opacity var(--lgc-anim-fast, 165ms) ease !important;
}

/* TIER 2 (G2): Setting Group Cards & Quota/Plan Cards (.agy-card)
   Note: .settings-modal-container is already an isolated Tier-1 Backdrop Root (isolation: isolate + blur(24px)),
   so omitting redundant per-card GPU backdrop-filter eliminates 50+ offscreen RenderPasses on tab switch with 0 visual change! */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: min(var(--lgc-g2-radius, 16px), 16px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
}

/* Hairline inner row dividers inside .agy-card */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div + div {
  border-top-color: var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

/* Subtle Tier-3 row hover tint inside setting cards (no per-row backdrop-filter so long lists scroll at 60fps) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div {
  transition: background-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-card > div:hover {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.035)) !important;
}

/* TIER 3 (G3) -> TIER 1 (G1) on Active: Mode Selection Radio Cards (Knowledge Work / Software Engineering) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.10)) !important;
  border-radius: 14px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  transition:
    background var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"]:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.095)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.20)) !important;
  transform: translate3d(0, var(--lgc-hover-lift, -1.5px), 0) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"]:active {
  transform: scale(var(--lgc-press-scale, 0.975)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"][aria-checked="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [role="radio"][data-checked] {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow), 0 0 0 1px var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  --tw-ring-shadow: 0 0 #0000 !important;
}

/* TIER 3 (G3) Track Well + TIER 1 (G1) Sliding Glass Pill: Segmented Controls ([data-slot="toggle-group"]) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme] :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme].dark :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] {
  position: relative !important;
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.16), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  overflow: hidden !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > .agy-lgc-seg-pill {
  position: absolute !important;
  top: 2px !important;
  left: 0 !important;
  height: calc(100% - 4px) !important;
  border-radius: 7px !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  contain: layout style !important;
  transition:
    transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    width var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    opacity var(--lgc-anim-fast, 165ms) ease !important;
}

/* Beat ID-specificity third-party :is(..., #ag-cs-settings-sec ...) pressed-button dark fill so sliding Tier-1 glass pill shines through */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[data-pressed],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body[data-agy-theme].dark :is(#agy-lgc-sp, .settings-modal-container) [data-slot="toggle-group"] > button[data-pressed] {
  position: relative !important;
  z-index: 2 !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 7px !important;
  transition: color var(--lgc-anim-fast, 165ms) ease, transform var(--lgc-anim-fast, 165ms) ease !important;
}

/* Fallback active style if a toggle-group does not yet have its sliding pill mounted */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"]:not([data-agy-lgc-seg="1"]) button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"]:not([data-agy-lgc-seg="1"]) button[data-pressed] {
  background-image: var(--lgc-sb-active-row-bg) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button[aria-pressed="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button[data-pressed] {
  color: var(--lgc-text-color, #ffffff) !important;
  font-weight: 560 !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-slot="toggle-group"] button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* TIER 3 (G3): Select Dropdown Triggers (.agy-select-trigger) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-select-trigger {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: var(--lgc-g3-radius, 10px) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container .agy-select-trigger:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger[data-popup-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger[aria-expanded="true"] {
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="combobox"].agy-select-trigger:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* TIER 3 (G3): Regular & Secondary Action Buttons inside Settings */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:not(.agy-button-icon-lg):not(.absolute):not([aria-label="Close"]):not([data-testid="delete-all-user-data-button"]):not(.bg-red-500):not(.bg-destructive) {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:not(.agy-button-icon-lg):not(.absolute):not([aria-label="Close"]):not([data-testid="delete-all-user-data-button"]):not(.bg-red-500):not(.bg-destructive):hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-g3-shadow), inset 0 1px 0.5px var(--lgc-g2-rim, rgba(255, 255, 255, 0.28)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button:active {
  transform: scale(var(--lgc-press-scale, 0.965)) !important;
}

/* Destructive Liquid Glass Buttons ("Delete All Data") — unmistakable semantic red tint + glass depth */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[data-testid="delete-all-user-data-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-red-500,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-destructive {
  background-color: rgba(224, 72, 72, 0.34) !important;
  background-image: linear-gradient(180deg, rgba(255, 132, 132, 0.28) 0%, rgba(212, 54, 54, 0.38) 100%) !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid rgba(255, 148, 148, 0.42) !important;
  box-shadow: 0 4px 14px -4px rgba(220, 48, 48, 0.42), inset 0 1px 0.5px rgba(255, 210, 210, 0.44) !important;
  color: #ffffff !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[data-testid="delete-all-user-data-button"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button.agy-button.bg-red-500:hover {
  background-color: rgba(232, 76, 76, 0.50) !important;
  border-color: rgba(255, 172, 172, 0.62) !important;
  box-shadow: 0 6px 18px -4px rgba(224, 56, 56, 0.55), inset 0 1px 0.5px rgba(255, 224, 224, 0.56) !important;
}

/* Toggle Switches inside Settings — Tier 3 Idle Track / Luminous Tier-1 Glass Active State + Spring Thumb */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"] {
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.24), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  transition:
    background-color var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"][aria-checked="false"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.08)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"][aria-checked="true"] {
  background-color: rgba(102, 162, 255, 0.58) !important;
  background-image: linear-gradient(180deg, rgba(164, 204, 255, 0.36) 0%, rgba(88, 148, 250, 0.56) 100%) !important;
  border-color: rgba(186, 218, 255, 0.54) !important;
  box-shadow:
    0 2px 12px -2px rgba(96, 156, 255, 0.45),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.48) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"] > span {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32), inset 0 1px 0.5px rgba(255, 255, 255, 0.95) !important;
  transition: transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container button[role="switch"]:active {
  transform: scale(0.96) !important;
}

/* Search & Text Inputs inside Settings — Tier 3 Idle -> Tier 1 Rim Light Boost on Focus */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container [data-agy-lgc-settings-search="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input[type="text"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input[type="search"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container input:not([type]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container textarea {
  border-radius: 10px !important;
  transition:
    background var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 210ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-search="1"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-muted,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-secondary,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) textarea {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) [data-agy-lgc-settings-search="1"]:focus-within,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-muted:focus,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) input.bg-secondary:focus,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body :is(#agy-lgc-sp, .settings-modal-container) textarea:focus {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.09)) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
  box-shadow: var(--lgc-shadow-focus) !important;
}

/* Shortcut Keycaps (kbd) — Tier 3 Tactile Glass Chips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body .settings-modal-container kbd {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.13)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  border-radius: 7px !important;
}

/* Nested Sub-Dialogs opened from inside Settings (e.g., Voice / Rules Editor) -> Tier 2 Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="dialog"].agy-dialog:not(.settings-modal-container) {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: var(--lgc-g2-radius, 18px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-micro, 240ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Smooth Tab-Switch Pane Glide & Staggered Card Cascade Animation (dual A/B keyframes avoid forced sync offsetWidth reflow!) */
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter {
  animation: agy-lgc-settings-pane-in var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b {
  animation: agy-lgc-settings-pane-in-b var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter {
  animation: agy-lgc-settings-card-in var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
  animation-delay: calc(var(--lgc-card-i, 0) * 28ms) !important;
}
html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter-b {
  animation: agy-lgc-settings-card-in-b var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
  animation-delay: calc(var(--lgc-card-i, 0) * 28ms) !important;
}

/* Reduced Motion Respect across Settings Modal & Global Surfaces (explicit targets — zero '*' bucket!) */
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-pane-enter,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-card-enter,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .settings-modal-container .agy-lgc-settings-card-enter-b,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-agy-lgc-settings-backdrop="1"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-base-ui-portal] .agy-overlay,
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-testid="fastpick"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] [data-testid="toast-notification"],
html[${DOM_IDS.attrActive}="1"][data-agy-lgc-reduced-motion="1"] .agy-toast {
  animation-duration: 0.01ms !important;
  animation-delay: 0ms !important;
  transition-duration: 0.01ms !important;
}
`;
  if (includeGlobal) out += `
/* ==========================================================================
   GLOBAL ANTIGRAVITY LIQUID GLASS SUITE (MODULES 1 - 5)
   Covers 100% of Antigravity UI surfaces & GPU-composited Apple animations:
   1. Ambient Atmospheric Depth Backdrop & Transparent Shell Pass-Through
   2. Conversation Stream (User Bubbles, Step Plans, Tool/Thinking Collapsibles,
      Code Blocks, Markdown Tables, Callouts, Artifact & Action Cards, Scrollbars)
   3. Global Modals, Command Palette (FastPick / Spotlight), Popovers, Model &
      Permission Panels, Context Menus, Hover Cards, Tooltips, Toasts & Voice Dock
   4. Workbench Panes (Right Aux Split Pane, Overview / Swarm Panel, Browser
      Omnibox Chrome, PDF Floating Toolbar & Bottom Terminal Header)
   5. Secondary Pages (Plugins / Customizations Marketplace, Automations,
      Running / Feeds Views, Home Screen & Global Sliding Segmented Pills)
   ========================================================================== */

@keyframes agy-lgc-popover-bloom {
  0% {
    opacity: 0;
    transform: translate3d(0, -4px, 0) scale(0.968);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-toast-in {
  0% {
    opacity: 0;
    transform: translate3d(0, 14px, 0) scale(0.96);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}

@keyframes agy-lgc-sheet-up {
  0% {
    opacity: 0;
    transform: translate3d(0, 22px, 0);
  }
  100% {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

/* --------------------------------------------------------------------------
   MODULE 1: Global Atmospheric Depth Canvas & Shell Pass-Through
   Provides out-of-the-box optical depth when used standalone on GitHub, and
   yields seamlessly when Wallpaper Engine (data-agy-we-active="1") is active.
   -------------------------------------------------------------------------- */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) body {
  background-color: #0b0d13 !important;
  background-image:
    radial-gradient(68% 54% at 16% 12%, rgba(94, 128, 214, 0.14) 0%, transparent 72%),
    radial-gradient(62% 50% at 86% 18%, rgba(142, 118, 212, 0.11) 0%, transparent 70%),
    radial-gradient(75% 58% at 52% 92%, rgba(64, 138, 178, 0.10) 0%, transparent 74%),
    linear-gradient(180deg, #0e1118 0%, #090b10 100%) !important;
  background-attachment: fixed !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"][${DOM_IDS.attrTheme}="light"]:not([data-agy-we-active="1"]) body {
  background-color: #eef2f8 !important;
  background-image:
    radial-gradient(68% 54% at 14% 10%, rgba(132, 168, 248, 0.20) 0%, transparent 72%),
    radial-gradient(60% 48% at 88% 16%, rgba(186, 164, 246, 0.16) 0%, transparent 70%),
    radial-gradient(72% 56% at 50% 94%, rgba(140, 206, 232, 0.16) 0%, transparent 74%),
    linear-gradient(180deg, #f5f7fc 0%, #e9eef7 100%) !important;
  background-attachment: fixed !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) #root,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) .agy-shell:not(.browser-hole-ancestor),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"]:not([data-agy-we-active="1"]) .agy-inset-shell:not(.browser-hole-ancestor),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="conversation-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="autoscroll-viewport"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="bundles-page"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="page-container"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="running-page"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="feeds-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="sidecars-view"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalAmbient}="1"] [data-testid="workspace-customizations-view"] {
  background-color: transparent !important;
}

/* --------------------------------------------------------------------------
   MODULE 2: Conversation Stream — Bubbles, Plans, Collapsibles, Code & Cards
   Zero per-item backdrop-filter inside scrolling chat for locked 165 FPS!
   -------------------------------------------------------------------------- */

/* Neutralize outer 1px wrapper frame around user message bubbles so glass bevel is crisp */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble-frame {
  background: transparent !important;
  background-color: transparent !important;
  padding: 0 !important;
}

/* User & Teammate Message Bubbles — Luminous Tier-2 Apple Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-bubble"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="teammate-message-bubble"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: 18px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-bubble"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-user-bubble:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
}

/* Attachment, Context, Mention & Document Micro-Pills inside Messages & Composer */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-document-chip"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="attached-context-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-composer-attachment"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="input-attachment"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-mention-chip"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="entity-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-pill"] {
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.06)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
  border-radius: 10px !important;
  transition:
    background var(--lgc-anim-fast, 160ms) ease,
    border-color var(--lgc-anim-fast, 160ms) ease,
    transform var(--lgc-anim-fast, 160ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="attached-context-pill"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="user-message-document-chip"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-pill"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.12)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Message Hover Action Buttons (Copy, Edit, Revert, More) */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="session-message-hover-actions"] button {
  border-radius: 8px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 150ms) ease,
    border-color var(--lgc-anim-fast, 150ms) ease,
    transform var(--lgc-anim-fast, 150ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="session-message-hover-actions"] button:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="user-message-actions"] button:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-floating-actions"] button:active {
  transform: scale(var(--lgc-press-scale, 0.95)) !important;
}

/* Live Step Checklist Card ([data-testid="step-plan"]) & Step Plan Chips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.17)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan-chip"] {
  border-radius: 999px !important;
  padding: 2px 8px !important;
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.05)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  transition: background var(--lgc-anim-fast, 160ms) ease, border-color var(--lgc-anim-fast, 160ms) ease, transform var(--lgc-anim-fast, 160ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="step-plan-chip"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.11)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Tool Groups, Thinking & Worked-For Collapsible Triggers */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="worked-for-collapsible"] {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition:
    background var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="worked-for-collapsible"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="tool-group-collapsible"][aria-expanded="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="thinking-collapsible-trigger"][aria-expanded="true"] {
  background: var(--lgc-g3-bg, rgba(255, 255, 255, 0.048)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.12) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="tool-group-collapsible"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="thinking-collapsible-trigger"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="worked-for-collapsible"]:active {
  transform: scale(0.988) !important;
}

/* Conversation Code Blocks (<pre>), Markdown Tables (.agy-md-table), Inline Code & Callouts */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] pre {
  contain: layout style !important;
  background-color: rgba(12, 14, 20, 0.52) !important;
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.035) 0%, rgba(10, 12, 18, 0.18) 100%) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 13px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.14), 0 6px 20px -10px rgba(0, 0, 0, 0.36) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="conversation-view"] pre {
  background-color: rgba(255, 255, 255, 0.68) !important;
  background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.86) 0%, rgba(238, 242, 250, 0.54) 100%) !important;
  border-color: rgba(15, 23, 42, 0.10) !important;
  box-shadow: inset 0 1px 0.5px #ffffff, 0 6px 18px -10px rgba(15, 23, 42, 0.10) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] :not(pre) > code {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.065)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.11)) !important;
  border-radius: 6px !important;
  padding: 1px 5px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.15)) !important;
  border-radius: 13px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table thead th {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.055)) !important;
  border-bottom: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.12)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table tbody tr {
  transition: background-color 140ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-md-table tbody tr:hover {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.04)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="markdown-table-menu"] {
  background: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="conversation-view"] blockquote,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-callout {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.038)) !important;
  border-radius: 11px !important;
  padding: 8px 14px !important;
  box-shadow: inset 0 1px 0.5px rgba(255, 255, 255, 0.10) !important;
}

/* Artifact Cards, Changed-Files Strips, Inline Permission, Ask-Question & Credential Cards */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .artifact-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="bubble-artifact-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="changed-files-card-header"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="inline-permission-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="inline-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="chat-credential-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="interaction-takeover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="queued-messages-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-card"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="bubble-artifact-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="changed-files-card-header"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="session-ref-card"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  transform: translate3d(0, -1.5px, 0) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="artifact-card"]:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="bubble-artifact-card"]:active {
  transform: scale(0.986) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="ask-question-option"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.042)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 12px !important;
  transition:
    background var(--lgc-anim-fast, 165ms) ease,
    border-color var(--lgc-anim-fast, 165ms) ease,
    transform var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="ask-question-option"]:hover {
  background-color: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.095)) !important;
  border-color: var(--lgc-g2-border, rgba(255, 255, 255, 0.22)) !important;
}

/* Floating Scroll-to-Bottom & Load-Older Capsules + Pearl Glass Overlay Scrollbars */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body .agy-scroll-bottom,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="load-older-messages-button"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}] body [data-testid="load-more-status-pill"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  transition:
    transform var(--lgc-anim-fast, 165ms) var(--lgc-ease-apple, ease),
    border-color var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body .agy-scroll-bottom:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="load-older-messages-button"]:hover {
  transform: translate3d(0, -1.5px, 0) scale(1.03) !important;
  border-color: var(--lgc-g1-rim, rgba(255, 255, 255, 0.42)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body .agy-scroll-bottom:active,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="load-older-messages-button"]:active {
  transform: scale(0.95) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="overlay-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="vertical-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"] body [data-testid="horizontal-scrollbar-thumb"] {
  background-color: rgba(255, 255, 255, 0.24) !important;
  border: 0.5px solid rgba(255, 255, 255, 0.28) !important;
  border-radius: 999px !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="overlay-scrollbar-thumb"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalConv}="1"][${DOM_IDS.attrTheme}="light"] body [data-testid="vertical-scrollbar-thumb"] {
  background-color: rgba(15, 23, 42, 0.22) !important;
  border-color: rgba(255, 255, 255, 0.55) !important;
}

/* --------------------------------------------------------------------------
   MODULE 3: Global Modals, Command Palette (FastPick), Popovers, Toasts & Voice
   -------------------------------------------------------------------------- */

/* Global Modal & Drawer Backdrops */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="modal-backdrop"]:not([data-agy-lgc-settings-backdrop="1"]),
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="bottom-sheet-backdrop"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body .aux-drawer-backdrop {
  background-color: rgba(6, 7, 11, 0.34) !important;
  -webkit-backdrop-filter: blur(6px) saturate(118%) !important;
  backdrop-filter: blur(6px) saturate(118%) !important;
  animation: agy-lgc-settings-backdrop-in var(--lgc-anim-panel, 260ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Command Palette / FastPick (Ctrl+K / Search) & Spotlight Panels — Tier 1 Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="fastpick"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-fastpick,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-spotlight-panel,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-spotlight-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="agent-remote-session-search"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 20px !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  isolation: isolate !important;
  animation: agy-lgc-settings-modal-in var(--lgc-anim-micro, 220ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body .agy-fastpick [role="option"] {
  border-radius: 10px !important;
  border: 1px solid transparent !important;
  transition: background 140ms ease, border-color 140ms ease, transform 140ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"][data-highlighted],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"][aria-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="fastpick"] [role="option"]:hover {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

/* Bottom Sheets & Media Lightbox Modal */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-sheet"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="media-modal"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(24px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-shadow) !important;
  animation: agy-lgc-sheet-up var(--lgc-anim-panel, 280ms) var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Portaled Popovers, Context Menus, Model/Permission Pickers, Hover Cards & Tooltips */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="context-menu-popup"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="context-menu-submenu-popup"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] .agy-overlay.surface-glass,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="side-panel-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="url-security-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="dictation-languages-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="session-ref-hover-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="scrollbar-markers-popover"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="conversation-navigator-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="conversation-navigator-group-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="sidebar-agent-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="coordinator-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [data-testid="lsp-symbol-hover-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-base-ui-portal] [role="tooltip"] {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: var(--lgc-g2-radius, 14px) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  animation: agy-lgc-popover-bloom 175ms var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-base-ui-portal] [role="menu"][data-open],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-base-ui-portal] [role="listbox"][data-open] {
  animation: agy-lgc-popover-bloom 175ms var(--lgc-ease-apple, cubic-bezier(0.22, 1, 0.36, 1)) both !important;
}

/* Model Picker Items & Effort Options inside Model Selector Panel */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-custom-item"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-effort-option"] {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background 145ms ease, border-color 145ms ease, transform 145ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-item"][data-highlighted],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"] body [data-testid="model-selector-custom-item"]:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.10)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
}

/* Toast Notifications & Voice Call Dock — Tier 1 Floating Liquid Glass */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="toast-notification"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="toast-permission"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body .agy-toast {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(150%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(20px) saturate(150%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  border-radius: 16px !important;
  box-shadow: var(--lgc-shadow) !important;
  color: var(--lgc-text-color, #f5f5f7) !important;
  animation: agy-lgc-toast-in 240ms var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)) both !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-dock"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-call-controls"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalModals}="1"][${DOM_IDS.attrTheme}] body [data-testid="voice-live-pill"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

/* --------------------------------------------------------------------------
   MODULE 4: Auxiliary Split Pane, Overview / Swarm Panel, Browser & Terminal
   Carefully preserves native <webview>, Monaco & xterm render canvases!
   -------------------------------------------------------------------------- */

/* Right Aux Split Pane Tabs, Artifact Header, Side-Question Drawer & Mini Floating Composer */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab {
  border-radius: 9px !important;
  border: 1px solid transparent !important;
  transition: background 150ms ease, border-color 150ms ease, transform 150ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab:hover {
  background: var(--lgc-g3-bg-hover, rgba(255, 255, 255, 0.08)) !important;
  border-color: var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab[aria-selected="true"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-aux-tab[data-active="true"] {
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="artifact-editor-header"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-host-header"] {
  background-color: transparent !important;
  background-image: var(--lgc-g3-bg) !important;
  border-bottom: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="side-question-panel"] {
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.18)) !important;
  border-radius: 16px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="aux-pane-floating-composer"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body .agy-floating-composer-pill {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g1-backdrop, blur(22px) saturate(155%)) !important;
  backdrop-filter: var(--lgc-g1-backdrop, blur(22px) saturate(155%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-shadow) !important;
}

/* Overview / Swarm / Coordinator / Running Subagent Cards */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-overview-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="coordinator-worker-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="running-items-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="subagent-node"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 14px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition: border-color 180ms ease, transform 180ms ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="overview-panel-overview-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="coordinator-worker-card"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.26)) !important;
}

/* Built-in Browser Omnibox & PDF Floating Toolbar */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="browser-omnibox-pill"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="browser-url-bar"] input {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.055)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.14)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="pdf-floating-toolbar"] {
  background-color: transparent !important;
  background-image: var(--lgc-g1-bg) !important;
  -webkit-backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  backdrop-filter: var(--lgc-g2-backdrop, blur(18px) saturate(145%)) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.22)) !important;
  border-radius: 999px !important;
  box-shadow: var(--lgc-shadow) !important;
}

/* Bottom Terminal Panel Header & Sidebar + Sash Resize Handle */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-terminal-panel"] {
  border-top: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"][${DOM_IDS.attrTheme}] body [data-testid="bottom-terminal-panel-sidebar"] {
  background-color: transparent !important;
  background-image: var(--lgc-g3-bg) !important;
  border-left: 1px solid var(--lgc-outer-hairline, rgba(255, 255, 255, 0.10)) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"] body [data-testid="sidebar-sash"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPanes}="1"] body [data-testid="tiling-splitter"]:hover {
  background-color: rgba(255, 255, 255, 0.18) !important;
}

/* --------------------------------------------------------------------------
   MODULE 5: Secondary Pages (Plugins / Customizations, Automations, Home)
   & Global Segmented Control Sliding Glass Pill
   -------------------------------------------------------------------------- */

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="customization-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="plugin-grant-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="mcp-server-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="sidecar-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-group"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-schedule-editor"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="automation-settings"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="cloud-trigger-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="feed-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="running-row"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="nux-card"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body .agy-tip-card,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="featured-carousel-member-tile"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="new-tab-card-extensions"] {
  contain: layout style !important;
  background-color: transparent !important;
  background-image: var(--lgc-g2-bg) !important;
  border: 1px solid var(--lgc-g2-border, rgba(255, 255, 255, 0.16)) !important;
  border-radius: 15px !important;
  box-shadow: var(--lgc-g2-shadow) !important;
  transition:
    border-color var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    box-shadow var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease),
    transform var(--lgc-anim-micro, 200ms) var(--lgc-ease-apple, ease) !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="customization-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="mcp-server-row"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="sidecar-row"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="feed-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="nux-card"]:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body .agy-tip-card:hover,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="featured-carousel-member-tile"]:hover {
  border-color: var(--lgc-g1-border, rgba(255, 255, 255, 0.28)) !important;
  transform: translate3d(0, -1.5px, 0) !important;
}

/* Search & Filter Inputs on Plugins Marketplace, Automations & Side Panels */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="marketplace-search-bundles"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="skills-rules-filter"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="file-tree-filter-input"],
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrGlobalPages}="1"][${DOM_IDS.attrTheme}] body [data-testid="new-tab-search-input"] {
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.045)) !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.13)) !important;
  border-radius: 11px !important;
  box-shadow: var(--lgc-g3-shadow) !important;
}

/* Global Segmented Controls ([data-agy-lgc-global-seg="1"]) — Track Well + Spring Sliding Glass Pill */
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] {
  position: relative !important;
  background-color: var(--lgc-g3-bg, rgba(255, 255, 255, 0.042)) !important;
  background-image: none !important;
  border: 1px solid var(--lgc-g3-border, rgba(255, 255, 255, 0.12)) !important;
  border-radius: 10px !important;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.16), inset 0 -0.5px 0 rgba(255, 255, 255, 0.08) !important;
  overflow: hidden !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > .agy-lgc-seg-pill {
  position: absolute !important;
  top: 2px !important;
  left: 0 !important;
  height: calc(100% - 4px) !important;
  border-radius: 7px !important;
  pointer-events: none !important;
  z-index: 1 !important;
  background-color: transparent !important;
  background-image: var(--lgc-sb-active-row-bg) !important;
  border: 1px solid var(--lgc-g1-border, rgba(255, 255, 255, 0.24)) !important;
  box-shadow: var(--lgc-sb-active-row-shadow) !important;
  contain: layout style !important;
  transition:
    transform var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    width var(--lgc-anim-micro, 220ms) var(--lgc-ease-spring, cubic-bezier(0.22, 1.08, 0.36, 1)),
    opacity var(--lgc-anim-fast, 165ms) ease !important;
}

html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > button,
html[${DOM_IDS.attrActive}="1"][${DOM_IDS.attrTheme}] body [data-slot="toggle-group"][data-agy-lgc-global-seg="1"] > [role="tab"] {
  position: relative !important;
  z-index: 2 !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-radius: 7px !important;
}

@media (prefers-reduced-motion: reduce) {
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-pane-enter-b,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter,
  html[${DOM_IDS.attrActive}="1"] .settings-modal-container .agy-lgc-settings-card-enter-b,
  html[${DOM_IDS.attrActive}="1"] [data-agy-lgc-settings-backdrop="1"],
  html[${DOM_IDS.attrActive}="1"] [data-base-ui-portal] .agy-overlay,
  html[${DOM_IDS.attrActive}="1"] [data-testid="fastpick"],
  html[${DOM_IDS.attrActive}="1"] [data-testid="toast-notification"] {
    animation: none !important;
  }
}
`;
  return out;
}

function buildSettingsLiquidGlassCss() {
  return buildHostLiquidGlassCss({ includeCore: false, includeSettings: true, includeGlobal: false });
}

// --- module: src/core/refraction-engine.mjs ---
// Dynamic Environment Refraction Engine for Apple Liquid Glass Chat Input.
// 1. Procedural curved-meniscus squircle displacement map (SVG <feImage> + <feDisplacementMap>)
// 2. Event-driven 5-point localized behind-composer environment color & luminance sampler
// 3. Self-sleeping rAF dynamic mouse-follow specular sheen controller



const SVG_NS = 'http://www.w3.org/2000/svg';

function detectOpticalCapabilities(win = globalThis) {
  const supportsBackdrop = Boolean(
    win?.CSS?.supports &&
      (win.CSS.supports('backdrop-filter', 'blur(4px)') ||
        win.CSS.supports('-webkit-backdrop-filter', 'blur(4px)')),
  );

  const ua = String(win?.navigator?.userAgent || '');
  const isChromium = /Chrome|Chromium|Electron|Edg\//i.test(ua);
  const supportsSvgBackdrop = supportsBackdrop && isChromium;

  const prefersReducedMotion = Boolean(
    win?.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const cores = Number(win?.navigator?.hardwareConcurrency || 8);
  const mem = Number(win?.navigator?.deviceMemory || 8);
  const isLowEndDevice = cores <= 2 || mem <= 2;

  return {
    supportsBackdrop,
    supportsSvgBackdrop,
    prefersReducedMotion,
    isLowEndDevice,
    cores,
    mem,
  };
}

/**
 * Generate a smooth meniscus-bevel refraction normal map as a PNG data URI.
 * `bevelRatio` (0.08..0.26) responds to `edgeRefraction`, sculpting wider or tighter
 * curved edge refraction while keeping the inner text core optically distortion-free.
 */
function generateLiquidDisplacementMap(doc = document, width = 256, height = 96, bevelRatio = 0.16) {
  if (!doc || typeof doc.createElement !== 'function') return '';
  try {
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) return '';

    const img = ctx.createImageData(width, height);
    const data = img.data;
    const ratio = clamp(Number(bevelRatio) || 0.16, 0.06, 0.32);
    const bevelX = Math.max(10, width * ratio);
    const bevelY = Math.max(10, height * Math.min(0.44, ratio * 1.75));

    for (let y = 0; y < height; y++) {
      const distTop = y;
      const distBot = height - 1 - y;
      const minY = Math.min(distTop, distBot);
      const tY = minY < bevelY ? 1 - minY / bevelY : 0;
      const nyEdge = tY > 0 ? Math.sin(tY * Math.PI * 0.5) * (distTop < distBot ? -1 : 1) : 0;

      for (let x = 0; x < width; x++) {
        const distLeft = x;
        const distRight = width - 1 - x;
        const minX = Math.min(distLeft, distRight);
        const tX = minX < bevelX ? 1 - minX / bevelX : 0;
        const nxEdge = tX > 0 ? Math.sin(tX * Math.PI * 0.5) * (distLeft < distRight ? -1 : 1) : 0;

        const edgeFade = Math.min(1, Math.min(minX, minY) / 2.5);
        const mag = Math.min(1, Math.hypot(nxEdge, nyEdge));
        const smooth = mag * mag * (3 - 2 * mag) * edgeFade;

        const rx = 128 + Math.round(nxEdge * smooth * 108);
        const gy = 128 + Math.round(nyEdge * smooth * 108);

        const idx = (y * width + x) * 4;
        data[idx] = clamp(rx, 0, 255);
        data[idx + 1] = clamp(gy, 0, 255);
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  } catch {
    return '';
  }
}

class SvgRefractionFilterHost {
  constructor(doc = document) {
    this.doc = doc;
    this.svgEl = null;
    this.feImageEl = null;
    this.dispEl = null;
    this._lastBucket = '';
    this._mapCache = new Map();
  }

  _getMapForBevel(bevelRatio = 0.16) {
    const bucket = (Math.round(clamp(bevelRatio, 0.06, 0.32) * 50) / 50).toFixed(2);
    if (!this._mapCache.has(bucket)) {
      const url = generateLiquidDisplacementMap(this.doc, 256, 96, Number(bucket));
      if (url) this._mapCache.set(bucket, url);
    }
    return { bucket, url: this._mapCache.get(bucket) || '' };
  }

  ensureMounted(scale = 0, bevelRatio = 0.16) {
    if (!this.doc || !this.doc.body) return false;
    const { bucket, url } = this._getMapForBevel(bevelRatio);
    if (!url) return false;

    let existing = this.doc.getElementById(DOM_IDS.svgHost);
    if (!existing) {
      const svg = this.doc.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('id', DOM_IDS.svgHost);
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      svg.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;pointer-events:none;opacity:0;';

      const defs = this.doc.createElementNS(SVG_NS, 'defs');
      const filter = this.doc.createElementNS(SVG_NS, 'filter');
      filter.setAttribute('id', DOM_IDS.refractFilter);
      filter.setAttribute('x', '0%');
      filter.setAttribute('y', '0%');
      filter.setAttribute('width', '100%');
      filter.setAttribute('height', '100%');
      filter.setAttribute('color-interpolation-filters', 'sRGB');

      const feImage = this.doc.createElementNS(SVG_NS, 'feImage');
      feImage.setAttribute('href', url);
      feImage.setAttribute('preserveAspectRatio', 'none');
      feImage.setAttribute('result', 'lgcLensMap');

      const feDisp = this.doc.createElementNS(SVG_NS, 'feDisplacementMap');
      feDisp.setAttribute('in', 'SourceGraphic');
      feDisp.setAttribute('in2', 'lgcLensMap');
      feDisp.setAttribute('scale', String(scale));
      feDisp.setAttribute('xChannelSelector', 'R');
      feDisp.setAttribute('yChannelSelector', 'G');

      filter.appendChild(feImage);
      filter.appendChild(feDisp);
      defs.appendChild(filter);
      svg.appendChild(defs);
      this.doc.body.appendChild(svg);

      this.svgEl = svg;
      this.feImageEl = feImage;
      this.dispEl = feDisp;
      this._lastBucket = bucket;
    } else {
      this.svgEl = existing;
      this.feImageEl = existing.querySelector('feImage');
      this.dispEl = existing.querySelector('feDisplacementMap');
      if (this.feImageEl && this._lastBucket !== bucket) {
        this.feImageEl.setAttribute('href', url);
        this._lastBucket = bucket;
      }
    }
    this.setScale(scale);
    return true;
  }

  setScale(scale) {
    if (this.dispEl) {
      const next = String(clamp(Number(scale) || 0, 0, 32));
      if (this.dispEl.getAttribute('scale') !== next) {
        this.dispEl.setAttribute('scale', next);
      }
    }
  }

  destroy() {
    const el = this.svgEl || this.doc?.getElementById(DOM_IDS.svgHost);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    this.svgEl = null;
    this.feImageEl = null;
    this.dispEl = null;
  }
}

function extractGradientColor(bgImage) {
  if (!bgImage || bgImage === 'none' || !bgImage.includes('gradient(')) return null;
  const matches = bgImage.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}/gi);
  if (!matches || matches.length === 0) return null;
  let r = 0, g = 0, b = 0, count = 0;
  for (let i = 0; i < Math.min(matches.length, 4); i++) {
    const c = parseCssColor(matches[i]);
    if (c && c.a > 0.08) {
      r += c.r;
      g += c.g;
      b += c.b;
      count += 1;
    }
  }
  if (!count) return null;
  return { r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count), a: 0.72 };
}

function compositeOver(fg, bg) {
  const a = clamp(fg.a, 0, 1);
  return [
    Math.round(fg.r * a + bg[0] * (1 - a)),
    Math.round(fg.g * a + bg[1] * (1 - a)),
    Math.round(fg.b * a + bg[2] * (1 - a)),
  ];
}

class EnvironmentSampler {
  constructor(win = window, doc = document) {
    this.win = win;
    this.doc = doc;
    this._patchCanvas = null;
    this._patchCtx = null;
    this._staticGridCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    this._cacheSample = null;
    this._cacheTs = 0;
    this._cacheEl = null;
  }

  invalidateCache() {
    this._cacheTs = 0;
  }

  _getStaticMediaGrid(el, natW, natH) {
    if (!this._staticGridCache || el.tagName === 'VIDEO') return null;
    const key =
      el.tagName === 'IMG'
        ? `${el.currentSrc || el.src || ''}|${natW}x${natH}`
        : `canvas|${el.getAttribute?.('data-bake-gen') || ''}|${natW}x${natH}`;
    if (el.tagName === 'CANVAS' && !el.hasAttribute?.('data-agy-we-baked')) return null;
    const hit = this._staticGridCache.get(el);
    if (hit && hit.key === key) return hit;
    try {
      const gw = 64;
      const gh = 36;
      const c = this.doc.createElement('canvas');
      c.width = gw;
      c.height = gh;
      const gctx = c.getContext('2d', { willReadFrequently: true });
      if (!gctx) return null;
      gctx.drawImage(el, 0, 0, gw, gh);
      const data = gctx.getImageData(0, 0, gw, gh).data;
      const entry = { key, gw, gh, data };
      this._staticGridCache.set(el, entry);
      return entry;
    } catch {
      return null;
    }
  }

  _sampleMediaPatch(el, sampleX, sampleY) {
    try {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const u = clamp((sampleX - rect.left) / rect.width, 0, 0.95);
      const v = clamp((sampleY - rect.top) / rect.height, 0, 0.95);
      const natW = el.naturalWidth || el.videoWidth || el.width || rect.width;
      const natH = el.naturalHeight || el.videoHeight || el.height || rect.height;
      if (!natW || !natH) return null;

      // Fast path for static <img> & pre-baked wallpaper <canvas>: sample cached 64x36 RAM buffer (0 GPU readback stall!)
      const grid = this._getStaticMediaGrid(el, natW, natH);
      if (grid) {
        const x0 = clamp(Math.floor(u * grid.gw), 0, grid.gw - 1);
        const y0 = clamp(Math.floor(v * grid.gh), 0, grid.gh - 1);
        const x1 = Math.min(grid.gw - 1, x0 + 4);
        const y1 = Math.min(grid.gh - 1, y0 + 3);
        let r = 0, g = 0, b = 0, n = 0;
        for (let yy = y0; yy <= y1; yy++) {
          for (let xx = x0; xx <= x1; xx++) {
            const idx = (yy * grid.gw + xx) * 4;
            if (grid.data[idx + 3] > 20) {
              r += grid.data[idx];
              g += grid.data[idx + 1];
              b += grid.data[idx + 2];
              n++;
            }
          }
        }
        if (!n) return null;
        return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), a: 0.9 };
      }

      if (!this._patchCanvas) {
        this._patchCanvas = this.doc.createElement('canvas');
        this._patchCanvas.width = 6;
        this._patchCanvas.height = 4;
        this._patchCtx = this._patchCanvas.getContext('2d', { willReadFrequently: true });
      }
      const ctx = this._patchCtx;
      if (!ctx) return null;
      ctx.clearRect(0, 0, 6, 4);
      ctx.drawImage(el, u * natW, v * natH, Math.max(4, natW * 0.08), Math.max(4, natH * 0.08), 0, 0, 6, 4);
      const d = ctx.getImageData(0, 0, 6, 4).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 20) {
          r += d[i];
          g += d[i + 1];
          b += d[i + 2];
          n++;
        }
      }
      if (!n) return null;
      return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), a: 0.9 };
    } catch {
      return null;
    }
  }

  detectHostTheme(composerEl) {
    const html = this.doc.documentElement;
    const body = this.doc.body;
    const attrTheme =
      body?.getAttribute('data-ag-cs-theme') ||
      html?.getAttribute('data-ag-cs-theme') ||
      body?.getAttribute('data-agy-theme') ||
      html?.getAttribute('data-agy-theme') ||
      html?.getAttribute('data-theme') ||
      body?.getAttribute('data-theme') ||
      '';
    if (/light/i.test(attrTheme)) return 'light';
    if (/dark/i.test(attrTheme)) return 'dark';
    if (html?.classList?.contains('theme-light') || html?.classList?.contains('light') || body?.classList?.contains('light')) {
      return 'light';
    }
    if (html?.classList?.contains('theme-dark') || html?.classList?.contains('dark') || body?.classList?.contains('dark')) {
      return 'dark';
    }

    const candidates = [composerEl?.parentElement, body, html].filter(Boolean);
    for (const el of candidates) {
      try {
        const bg = parseCssColor(this.win.getComputedStyle(el).backgroundColor);
        if (bg && bg.a >= 0.5) {
          return relativeLuminance(bg.r, bg.g, bg.b) >= 0.44 ? 'light' : 'dark';
        }
      } catch {
        /* ignore */
      }
    }
    if (this.win?.matchMedia?.('(prefers-color-scheme: light)').matches) return 'light';
    return 'dark';
  }

  _probePoint(x, y, composerEl, fallbackRgb) {
    if (!this.doc.elementsFromPoint) return { rgb: fallbackRgb, source: 'fallback' };
    const stack = this.doc.elementsFromPoint(x, y);
    const layers = [];
    let source = 'page';

    for (let i = 0; i < stack.length; i++) {
      const el = stack[i];
      if (!el || el === composerEl || composerEl.contains(el)) continue;
      if (el.hasAttribute?.('data-agy-lgc-dock') || el.hasAttribute?.('data-agy-lgc-shell-wrap')) continue;
      if (el.id === DOM_IDS.controlCenterHost || el.id === DOM_IDS.svgHost) continue;

      const tag = el.tagName;
      if (tag === 'IMG' || tag === 'CANVAS' || tag === 'VIDEO') {
        const mediaCol = this._sampleMediaPatch(el, x, y);
        if (mediaCol) {
          layers.push(mediaCol);
          source = tag.toLowerCase();
          break;
        }
      }

      let style;
      try {
        style = this.win.getComputedStyle(el);
      } catch {
        continue;
      }
      const bg = parseCssColor(style.backgroundColor);
      if (bg && bg.a > 0.03) {
        layers.push(bg);
        if (source === 'page' && tag !== 'BODY' && tag !== 'HTML') {
          source = el.getAttribute('data-testid') || el.className?.toString().split(/\s+/)[0] || tag.toLowerCase();
        }
        if (bg.a >= 0.96) break;
      } else {
        const grad = extractGradientColor(style.backgroundImage);
        if (grad) {
          layers.push(grad);
          source = 'gradient';
        }
      }
    }

    let current = fallbackRgb;
    for (let i = layers.length - 1; i >= 0; i--) {
      current = compositeOver(layers[i], current);
    }
    return { rgb: current, source };
  }

  sampleBehind(composerEl, { force = false, maxAgeMs = 600 } = {}) {
    const now = Date.now();
    if (!force && this._cacheSample && this._cacheEl === composerEl && now - this._cacheTs < maxAgeMs) {
      return this._cacheSample;
    }
    const detectedTheme = this.detectHostTheme(composerEl);
    const fallbackRgb = detectedTheme === 'light' ? [245, 246, 248] : [16, 17, 21];

    if (!composerEl || typeof composerEl.getBoundingClientRect !== 'function') {
      return {
        avgRgb: fallbackRgb,
        leftRgb: fallbackRgb,
        centerRgb: fallbackRgb,
        rightRgb: fallbackRgb,
        luma: relativeLuminance(...fallbackRgb),
        detectedTheme,
        source: 'fallback',
      };
    }

    const rect = composerEl.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 16) {
      return {
        avgRgb: fallbackRgb,
        leftRgb: fallbackRgb,
        centerRgb: fallbackRgb,
        rightRgb: fallbackRgb,
        luma: relativeLuminance(...fallbackRgb),
        detectedTheme,
        source: 'hidden',
      };
    }

    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 800;
    const probeY = clamp(rect.top + rect.height * 0.45, 4, vh - 4);
    const ratios = [0.12, 0.30, 0.50, 0.70, 0.88];
    const samples = ratios.map((r) => {
      const px = clamp(rect.left + rect.width * r, 4, vw - 4);
      return this._probePoint(px, probeY, composerEl, fallbackRgb);
    });

    const avg = [0, 0, 0];
    for (const s of samples) {
      avg[0] += s.rgb[0];
      avg[1] += s.rgb[1];
      avg[2] += s.rgb[2];
    }
    const avgRgb = avg.map((v) => Math.round(v / samples.length));
    const leftRgb = [
      Math.round((samples[0].rgb[0] + samples[1].rgb[0]) / 2),
      Math.round((samples[0].rgb[1] + samples[1].rgb[1]) / 2),
      Math.round((samples[0].rgb[2] + samples[1].rgb[2]) / 2),
    ];
    const centerRgb = samples[2].rgb;
    const rightRgb = [
      Math.round((samples[3].rgb[0] + samples[4].rgb[0]) / 2),
      Math.round((samples[3].rgb[1] + samples[4].rgb[1]) / 2),
      Math.round((samples[3].rgb[2] + samples[4].rgb[2]) / 2),
    ];

    // Stabilize against 1-bit rounding jitter so unchanged backdrops don't dirty CSS custom properties
    const prev = this._cacheSample;
    const nearEq = (a, b) => a && b && Math.abs(a[0] - b[0]) <= 2 && Math.abs(a[1] - b[1]) <= 2 && Math.abs(a[2] - b[2]) <= 2;
    if (
      prev &&
      prev.detectedTheme === detectedTheme &&
      nearEq(prev.avgRgb, avgRgb) &&
      nearEq(prev.leftRgb, leftRgb) &&
      nearEq(prev.centerRgb, centerRgb) &&
      nearEq(prev.rightRgb, rightRgb)
    ) {
      this._cacheTs = now;
      this._cacheEl = composerEl;
      return prev;
    }

    const result = {
      avgRgb,
      leftRgb,
      centerRgb,
      rightRgb,
      luma: relativeLuminance(...avgRgb),
      detectedTheme,
      source: samples[2].source || 'page',
    };
    this._cacheSample = result;
    this._cacheTs = now;
    this._cacheEl = composerEl;
    return result;
  }
}

class DynamicLightController {
  constructor(composerEl, winOrOpts = window) {
    const isOpts = winOrOpts && typeof winOrOpts === 'object' && !('requestAnimationFrame' in winOrOpts);
    const win = isOpts ? (winOrOpts.win || window) : (winOrOpts || window);
    this.el = composerEl;
    this.win = win;
    // Target leaf .agy-lgc-light-layer (contain: strict) instead of ancestor with 1000+ children!
    this.lightTarget = (isOpts && winOrOpts.lightTargetEl) || composerEl.querySelector?.(':scope > .agy-lgc-light-layer') || composerEl;
    this.enabled = true;
    this.targetX = 0.5;
    this.targetY = 0.2;
    this.curX = 0.5;
    this.curY = 0.2;
    this.active = 0;
    this.targetActive = 0;
    this._raf = 0;
    this._cachedRect = null;
    this._lastMx = '';
    this._lastMy = '';
    this._lastMa = '';
    this._abort = new AbortController();

    this._onEnter = this._onEnter.bind(this);
    this._onMove = this._onMove.bind(this);
    this._onLeave = this._onLeave.bind(this);
    this._onResize = this._onResize.bind(this);
    this._tick = this._tick.bind(this);

    const sig = this._abort.signal;
    this.el.addEventListener('pointerenter', this._onEnter, { passive: true, signal: sig });
    this.el.addEventListener('pointermove', this._onMove, { passive: true, signal: sig });
    this.el.addEventListener('pointerleave', this._onLeave, { passive: true, signal: sig });
    this.win.addEventListener('resize', this._onResize, { passive: true, signal: sig });
  }

  setLightTarget(targetEl) {
    if (targetEl) this.lightTarget = targetEl;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      this.targetActive = 0;
      this.curX = 0.5;
      this.curY = 0.2;
      this.active = 0;
      this._cachedRect = null;
      this._applyCss();
      if (this._raf) {
        this.win.cancelAnimationFrame(this._raf);
        this._raf = 0;
      }
    }
  }

  _onEnter() {
    if (!this.enabled) return;
    this._cachedRect = this.el.getBoundingClientRect();
  }

  _onResize() {
    this._cachedRect = null;
  }

  _onMove(e) {
    if (!this.enabled) return;
    let rect = this._cachedRect;
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      rect = this.el.getBoundingClientRect();
      this._cachedRect = rect;
    }
    if (rect.width <= 0 || rect.height <= 0) return;
    this.targetX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    this.targetY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    this.targetActive = 1;
    this._kick();
  }

  _onLeave() {
    this._cachedRect = null;
    this.targetActive = 0;
    this._kick();
  }

  _kick() {
    if (!this._raf) {
      this._raf = this.win.requestAnimationFrame(this._tick);
    }
  }

  _applyCss() {
    const target = this.lightTarget?.isConnected ? this.lightTarget : this.el;
    if (!target) return;
    const mx = `${(this.curX * 100).toFixed(1)}%`;
    const my = `${(this.curY * 100).toFixed(1)}%`;
    const ma = this.active.toFixed(3);
    if (mx !== this._lastMx) {
      target.style.setProperty('--lgc-mouse-x', mx);
      this._lastMx = mx;
    }
    if (my !== this._lastMy) {
      target.style.setProperty('--lgc-mouse-y', my);
      this._lastMy = my;
    }
    if (ma !== this._lastMa) {
      target.style.setProperty('--lgc-mouse-active', ma);
      this._lastMa = ma;
    }
  }

  _tick() {
    this._raf = 0;
    const ease = 0.16;
    this.curX += (this.targetX - this.curX) * ease;
    this.curY += (this.targetY - this.curY) * ease;
    this.active += (this.targetActive - this.active) * ease;
    this._applyCss();

    const settled =
      Math.abs(this.targetX - this.curX) < 0.002 &&
      Math.abs(this.targetY - this.curY) < 0.002 &&
      Math.abs(this.targetActive - this.active) < 0.005;

    if (!settled) {
      this._raf = this.win.requestAnimationFrame(this._tick);
    }
  }

  destroy() {
    this._abort.abort();
    if (this._raf) {
      this.win.cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }
}

// --- module: src/core/liquid-physics.mjs ---
// Viscoelastic Liquid Glass Drag-Stretch & Rebound Physics Engine.
// Implements:
// 1. Velocity-driven directional elongation along motion axis (faster drag -> stronger stretch)
// 2. Viscoelastic spring-damper follow (fluid lag behind cursor, never rigid 1:1 tracking)
// 3. Natural underdamped elastic rebound when pointer is released (auto-sleeps at 0% CPU)
// 4. Real-time refraction boost callback during active motion & rebound
// 5. Directional edge highlight sweep following pointer position & drag vector


/**
 * Pure 1-step spring-damper integration (semi-implicit Euler with clamped dt).
 */
function stepSpring(cur, vel, target, stiffness = 260, damping = 18, dt = 1 / 60) {
  const safeDt = clamp(dt, 0.004, 0.033);
  const force = (target - cur) * stiffness;
  const nextVel = (vel + force * safeDt) * Math.max(0, 1 - damping * safeDt);
  const nextCur = cur + nextVel * safeDt;
  return { value: nextCur, velocity: nextVel };
}

/**
 * Compute CSS directional stretch transform along motion vector `(vx, vy)` + spring displacement `(tx, ty)`.
 * Uses `rotate(θ) scale(1 + stretch, 1 - squash) rotate(-θ)` for true volume-preserving liquid deformation.
 */
function buildLiquidStretchTransform({
  tx = 0,
  ty = 0,
  vx = 0,
  vy = 0,
  maxStretch = 0.22,
  stretchGain = 0.00022,
} = {}) {
  const speed = Math.hypot(vx, vy);
  const rawStretch = Math.tanh(speed * stretchGain) * maxStretch;
  const stretch = clamp(rawStretch, 0, maxStretch);
  const squash = stretch * 0.44;

  const hasMove = Math.abs(tx) > 0.05 || Math.abs(ty) > 0.05;
  const hasStretch = stretch > 0.002;
  if (!hasMove && !hasStretch) {
    return { transform: 'none', stretch: 0, angleDeg: 135, intensity: 0 };
  }

  const angleRad = speed > 12 ? Math.atan2(vy, vx) : Math.atan2(ty, tx);
  const angleDeg = (angleRad * 180) / Math.PI;
  const sx = (1 + stretch).toFixed(4);
  const sy = (1 - squash).toFixed(4);
  const degStr = angleDeg.toFixed(2);

  const transform = [
    `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`,
    hasStretch ? `rotate(${degStr}deg) scale(${sx}, ${sy}) rotate(${(-angleDeg).toFixed(2)}deg)` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    transform,
    stretch,
    angleDeg,
    intensity: clamp(stretch / Math.max(0.01, maxStretch) + Math.hypot(tx, ty) / 36, 0, 1.5),
  };
}

/**
 * Interactive Liquid Glass Drag-Stretch Controller.
 * Attaches cleanly to any glass surface (menu bar capsule, left sidebar panel, or task rows)
 * without breaking normal clicks (< 6px threshold) or vertical mousewheel scrolling.
 */
class LiquidDragStretchController {
  constructor({
    hitTarget,
    visualTargets = null,
    lightTargets = null,
    rimTargets = null,
    win = window,
    maxTravel = 20,
    maxStretch = 0.18,
    stretchGain = 0.00022,
    stiffness = 220,
    damping = 14,
    dragThreshold = 5,
    onMotion = null,
    shouldIgnoreStart = null,
  }) {
    this.hitTarget = hitTarget;
    this.visualTargets = Array.isArray(visualTargets) && visualTargets.length > 0 ? visualTargets : [hitTarget];
    this.lightTargets = Array.isArray(lightTargets) && lightTargets.length > 0 ? lightTargets : this.visualTargets;
    this.rimTargets = Array.isArray(rimTargets) && rimTargets.length > 0 ? rimTargets : this.visualTargets;
    this.win = win;
    this.maxTravel = maxTravel;
    this.maxStretch = maxStretch;
    this.stretchGain = stretchGain;
    this.stiffness = stiffness;
    this.damping = damping;
    this.dragThreshold = dragThreshold;
    this.onMotion = onMotion;
    this.shouldIgnoreStart = shouldIgnoreStart;

    this.enabled = true;
    this.intensityScale = 1;
    this.baseLightAngle = 135;

    this._dragging = false;
    this._dragActivated = false;
    this._pointerId = null;
    this._startX = 0;
    this._startY = 0;
    this._lastX = 0;
    this._lastY = 0;
    this._lastTime = 0;

    // Spring state
    this._tx = 0;
    this._ty = 0;
    this._vx = 0;
    this._vy = 0;
    this._targetX = 0;
    this._targetY = 0;

    // Velocity-driven stretch spring
    this._svx = 0;
    this._svy = 0;
    this._targetSvx = 0;
    this._targetSvy = 0;

    // Edge highlight angle & pointer glow
    this._mouseX = 50;
    this._mouseY = 25;
    this._glowActive = 0;
    this._targetGlow = 0;
    this._lightAngle = 135;

    this._raf = 0;
    this._lastFrameTs = 0;
    this._cachedRect = null;
    this._lastTransformCss = '';
    this._lastLightVars = { mx: '', my: '', ma: '', ang: '', glow: '' };
    this._lastMotionEmit = -1;
    this._abort = new AbortController();

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onHoverMove = this._onHoverMove.bind(this);
    this._onHoverLeave = this._onHoverLeave.bind(this);
    this._tick = this._tick.bind(this);

    const sig = this._abort.signal;
    this.hitTarget.addEventListener('pointerdown', this._onPointerDown, { passive: true, signal: sig });
    this.hitTarget.addEventListener('pointermove', this._onHoverMove, { passive: true, signal: sig });
    this.hitTarget.addEventListener('pointerleave', this._onHoverLeave, { passive: true, signal: sig });
  }

  setOptions({ enabled, intensityScale, baseLightAngle } = {}) {
    if (typeof enabled === 'boolean') this.enabled = enabled;
    if (typeof intensityScale === 'number' && Number.isFinite(intensityScale)) {
      this.intensityScale = clamp(intensityScale, 0, 2);
    }
    if (typeof baseLightAngle === 'number' && Number.isFinite(baseLightAngle)) {
      this.baseLightAngle = baseLightAngle;
    }
    if (!this.enabled) {
      this._resetImmediate();
    }
  }

  _resetImmediate() {
    this._dragging = false;
    this._dragActivated = false;
    this._tx = 0;
    this._ty = 0;
    this._vx = 0;
    this._vy = 0;
    this._targetX = 0;
    this._targetY = 0;
    this._svx = 0;
    this._svy = 0;
    this._targetSvx = 0;
    this._targetSvy = 0;
    this._glowActive = 0;
    this._targetGlow = 0;
    this._applyVisuals(0);
    if (this._raf) {
      this.win.cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
  }

  _updateHoverLight(clientX, clientY, refreshRect = false) {
    if (refreshRect || !this._cachedRect || this._cachedRect.width <= 0) {
      this._cachedRect = this.hitTarget.getBoundingClientRect();
    }
    const rect = this._cachedRect;
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const nx = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((clientY - rect.top) / rect.height, 0, 1);
    this._mouseX = nx * 100;
    this._mouseY = ny * 100;
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    if (Math.hypot(dx, dy) > 0.04) {
      this._lightAngle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    }
  }

  _onHoverMove(e) {
    if (!this.enabled || this._dragging) return;
    this._updateHoverLight(e.clientX, e.clientY, !this._cachedRect);
    this._targetGlow = 0.72;
    this._kick();
  }

  _onHoverLeave() {
    this._cachedRect = null;
    if (this._dragging) return;
    this._targetGlow = 0;
    this._lightAngle = this.baseLightAngle;
    this._kick();
  }

  _onPointerDown(e) {
    if (!this.enabled || e.button !== 0) return;
    if (typeof this.shouldIgnoreStart === 'function' && this.shouldIgnoreStart(e)) return;

    this._dragging = true;
    this._dragActivated = false;
    this._pointerId = e.pointerId;
    this._startX = e.clientX;
    this._startY = e.clientY;
    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this._lastTime = performance.now();
    this._updateHoverLight(e.clientX, e.clientY, true);

    this.win.addEventListener('pointermove', this._onPointerMove, { passive: true });
    this.win.addEventListener('pointerup', this._onPointerUp, { passive: true });
    this.win.addEventListener('pointercancel', this._onPointerUp, { passive: true });
    this.win.addEventListener('blur', this._onPointerUp, { passive: true });
  }

  _onPointerMove(e) {
    if (!this._dragging || (this._pointerId !== null && e.pointerId !== this._pointerId)) return;
    const totalDx = e.clientX - this._startX;
    const totalDy = e.clientY - this._startY;
    const dist = Math.hypot(totalDx, totalDy);

    if (!this._dragActivated) {
      if (dist < this.dragThreshold) return;
      this._dragActivated = true;
      this.hitTarget.setAttribute('data-agy-lgc-dragging', '1');
    }

    const now = performance.now();
    const dt = Math.max(0.006, (now - this._lastTime) / 1000);
    const stepDx = e.clientX - this._lastX;
    const stepDy = e.clientY - this._lastY;
    const instVx = stepDx / dt;
    const instVy = stepDy / dt;

    this._lastX = e.clientX;
    this._lastY = e.clientY;
    this._lastTime = now;

    // Hyperbolic soft tether so glass resists smoothly like dense liquid rather than detaching rigidly
    const limit = this.maxTravel * this.intensityScale;
    this._targetX = limit > 0 ? Math.tanh(totalDx / (limit * 2.4)) * limit : 0;
    this._targetY = limit > 0 ? Math.tanh(totalDy / (limit * 2.4)) * limit : 0;

    // Velocity feeds directional stretch & directional edge highlight
    this._targetSvx = instVx * this.intensityScale;
    this._targetSvy = instVy * this.intensityScale;
    this._updateHoverLight(e.clientX, e.clientY);
    if (Math.hypot(instVx, instVy) > 30) {
      this._lightAngle = (Math.atan2(instVy, instVx) * 180) / Math.PI + 90;
    }
    this._targetGlow = 1;
    this._kick();
  }

  _onPointerUp() {
    if (!this._dragging) return;
    const wasDragged = this._dragActivated;
    this._dragging = false;
    this._dragActivated = false;
    this._pointerId = null;

    this.win.removeEventListener('pointermove', this._onPointerMove);
    this.win.removeEventListener('pointerup', this._onPointerUp);
    this.win.removeEventListener('pointercancel', this._onPointerUp);
    this.win.removeEventListener('blur', this._onPointerUp);

    this.hitTarget.removeAttribute('data-agy-lgc-dragging');

    if (wasDragged) {
      // Suppress accidental click right after dragging a task row or menu bar pill
      const suppressClick = (ce) => {
        ce.preventDefault();
        ce.stopPropagation();
      };
      this.hitTarget.addEventListener('click', suppressClick, { capture: true, once: true });
      this.win.setTimeout(() => {
        this.hitTarget.removeEventListener('click', suppressClick, { capture: true });
      }, 120);
    }

    // Release -> elastic spring-back to original rest shape & position
    this._targetX = 0;
    this._targetY = 0;
    this._targetSvx = 0;
    this._targetSvy = 0;
    this._targetGlow = 0;
    this._lightAngle = this.baseLightAngle;
    this._kick();
  }

  _kick() {
    if (!this._raf) {
      this._lastFrameTs = performance.now();
      this._raf = this.win.requestAnimationFrame(this._tick);
    }
  }

  _applyVisuals(motionLevel) {
    const stretched = buildLiquidStretchTransform({
      tx: this._tx,
      ty: this._ty,
      vx: this._svx,
      vy: this._svy,
      maxStretch: this.maxStretch * this.intensityScale,
      stretchGain: this.stretchGain,
    });

    const mx = `${this._mouseX.toFixed(1)}%`;
    const my = `${this._mouseY.toFixed(1)}%`;
    const ma = this._glowActive.toFixed(2);
    const ang = `${this._lightAngle.toFixed(1)}deg`;
    const glow = clamp(stretched.intensity, 0, 1).toFixed(2);
    const prevL = this._lastLightVars;
    const tfChanged =
      stretched.transform === 'none'
        ? this._lastTransformCss !== 'none'
        : this._lastTransformCss !== stretched.transform;
    const mxCh = prevL.mx !== mx;
    const myCh = prevL.my !== my;
    const maCh = prevL.ma !== ma;
    const angCh = prevL.ang !== ang;
    const glowCh = prevL.glow !== glow;

    if (tfChanged) {
      for (const target of this.visualTargets) {
        if (!target || !target.isConnected) continue;
        if (stretched.transform === 'none') {
          target.style.removeProperty('--lgc-drag-transform');
        } else {
          target.style.setProperty('--lgc-drag-transform', stretched.transform);
        }
      }
    }
    if (mxCh || myCh || maCh || glowCh) {
      for (const target of this.lightTargets) {
        if (!target || !target.isConnected) continue;
        if (mxCh) target.style.setProperty('--lgc-mouse-x', mx);
        if (myCh) target.style.setProperty('--lgc-mouse-y', my);
        if (maCh) target.style.setProperty('--lgc-mouse-active', ma);
        if (glowCh) target.style.setProperty('--lgc-drag-glow', glow);
      }
    }
    if (angCh || glowCh) {
      for (const target of this.rimTargets) {
        if (!target || !target.isConnected) continue;
        if (angCh) target.style.setProperty('--lgc-drag-light-angle', ang);
        if (glowCh && !this.lightTargets.includes(target)) {
          target.style.setProperty('--lgc-drag-glow', glow);
        }
      }
    }
    if (tfChanged || mxCh || myCh || maCh || angCh || glowCh) {
      prevL.mx = mx;
      prevL.my = my;
      prevL.ma = ma;
      prevL.ang = ang;
      prevL.glow = glow;
    }
    this._lastTransformCss = stretched.transform;

    if (typeof this.onMotion === 'function') {
      const rounded = Math.round(motionLevel * 20) / 20;
      if (rounded !== this._lastMotionEmit || motionLevel === 0) {
        this._lastMotionEmit = rounded;
        this.onMotion(motionLevel, stretched);
      }
    }
  }

  _tick(now) {
    this._raf = 0;
    const dt = clamp((now - (this._lastFrameTs || now)) / 1000, 0.004, 0.032);
    this._lastFrameTs = now;

    // 2x substep spring integration prevents stepiness on frame jitter or high-refresh screens
    const subDt = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      const sx = stepSpring(this._tx, this._vx, this._targetX, this.stiffness, this.damping, subDt);
      const sy = stepSpring(this._ty, this._vy, this._targetY, this.stiffness, this.damping, subDt);
      this._tx = sx.value;
      this._ty = sy.value;
      this._vx = sx.velocity;
      this._vy = sy.velocity;
    }

    // Frame-rate independent exponential smoothing (silky at 60Hz, 120Hz, 144Hz)
    if (this._dragging) {
      const holdDecay = Math.exp(-11 * dt);
      this._targetSvx *= holdDecay;
      this._targetSvy *= holdDecay;
    }
    const stretchAlpha = 1 - Math.exp(-18 * dt);
    this._svx += (this._targetSvx - this._svx) * stretchAlpha;
    this._svy += (this._targetSvy - this._svy) * stretchAlpha;
    const glowAlpha = 1 - Math.exp(-14 * dt);
    this._glowActive += (this._targetGlow - this._glowActive) * glowAlpha;

    const motionLevel = clamp(
      Math.hypot(this._tx, this._ty) / Math.max(8, this.maxTravel) +
        Math.hypot(this._svx, this._svy) / 1400,
      0,
      1.5,
    );

    this._applyVisuals(motionLevel);

    const settled =
      !this._dragging &&
      Math.abs(this._tx) < 0.08 &&
      Math.abs(this._ty) < 0.08 &&
      Math.abs(this._vx) < 0.8 &&
      Math.abs(this._vy) < 0.8 &&
      Math.abs(this._svx) < 6 &&
      Math.abs(this._svy) < 6 &&
      Math.abs(this._glowActive - this._targetGlow) < 0.015;

    if (!settled) {
      this._raf = this.win.requestAnimationFrame(this._tick);
    } else {
      this._tx = 0;
      this._ty = 0;
      this._vx = 0;
      this._vy = 0;
      this._svx = 0;
      this._svy = 0;
      this._glowActive = this._targetGlow;
      this._applyVisuals(0);
    }
  }

  destroy() {
    this._abort.abort();
    this.win.removeEventListener('pointermove', this._onPointerMove);
    this.win.removeEventListener('pointerup', this._onPointerUp);
    this.win.removeEventListener('pointercancel', this._onPointerUp);
    this.win.removeEventListener('blur', this._onPointerUp);
    if (this._raf) {
      this.win.cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this.hitTarget.removeAttribute('data-agy-lgc-dragging');
    for (const target of new Set([...this.visualTargets, ...this.lightTargets, ...this.rimTargets])) {
      if (!target) continue;
      target.style.removeProperty('--lgc-drag-transform');
      target.style.removeProperty('--lgc-drag-light-angle');
      target.style.removeProperty('--lgc-drag-glow');
      target.style.removeProperty('--lgc-mouse-x');
      target.style.removeProperty('--lgc-mouse-y');
      target.style.removeProperty('--lgc-mouse-active');
    }
    if (typeof this.onMotion === 'function') {
      this.onMotion(0, { stretch: 0, angleDeg: 135, intensity: 0 });
    }
  }
}

// --- module: src/core/native-liquid-lens.mjs ---
// Reusable Apple Liquid Glass Draggable Capsule Lens Engine for Native Antigravity Controls.
// Brings the exact bottom-bar fluid draggable lens experience directly onto:
// 1. Left Sidebar Task List (axis: 'vertical') — grab & slide the active glass capsule up/down
//    across tasks with elastic follow, directional velocity stretch, inertia glide, magnetic snap,
//    adjacent liquid fusion bridge, dynamic Fresnel rim highlight, and real native session switching.
// 2. Top-Left Menu Bar Capsule (axis: 'horizontal') — glide the inner Liquid Glass capsule across
//    Antigravity / 工作区 / 视图 / 窗口 with smooth width morphing, velocity stretch, magnetic snap,
//    adjacent fusion bridge, subtle outer pill viscoelastic follow, and release-to-open native menu.



const SHADOW_LENS_CSS = [
  ':host{display:block;position:absolute;inset:0;pointer-events:none;z-index:2;overflow:visible;contain:layout style;}',
  '.agy-lgc-native-lens{position:absolute;top:0;left:0;pointer-events:none;z-index:2;border-radius:11px;background-color:transparent;background-image:var(--lgc-sb-active-row-bg);box-shadow:var(--lgc-sb-active-row-shadow);transform-origin:center center;backface-visibility:hidden;contain:layout style;}',
  '.agy-lgc-native-lens[data-axis="horizontal"]{border-radius:999px;z-index:2;}',
  '.agy-lgc-native-lens[data-dragging="1"]{will-change:transform,width,height;box-shadow:0 12px 28px -8px rgba(0,0,0,0.56),inset 0 1.2px 1px rgba(255,255,255,0.52),inset 0 -0.5px 0.6px rgba(255,255,255,0.14);}',
  ':host-context([data-agy-lgc-theme="light"]) .agy-lgc-native-lens[data-dragging="1"]{box-shadow:0 10px 24px -8px rgba(15,23,42,0.22),inset 0 1.2px 1px #ffffff;}',
  '.agy-lgc-native-lens-rim{position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;background:linear-gradient(var(--lgc-lens-angle,135deg),var(--lgc-rim-bright,rgba(255,255,255,0.66)) 0%,var(--lgc-rim-mid,rgba(255,255,255,0.18)) 28%,var(--lgc-rim-dim,rgba(255,255,255,0.04)) 55%,var(--lgc-rim-mid,rgba(255,255,255,0.18)) 85%,var(--lgc-rim-bright,rgba(255,255,255,0.52)) 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;}',
  '.agy-lgc-native-lens-spot{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:radial-gradient(130px circle at var(--lgc-lens-spot-x,50%) var(--lgc-lens-spot-y,30%),rgba(255,255,255,var(--lgc-lens-spot-alpha,0.16)) 0%,transparent 70%);}',
  '.agy-lgc-native-bridge{position:absolute;top:0;left:0;pointer-events:none;z-index:1;border-radius:999px;opacity:0;background:radial-gradient(ellipse at center,rgba(255,255,255,0.24) 0%,rgba(255,255,255,0.05) 70%,transparent 100%);filter:blur(5px);contain:layout style;}',
  ':host-context([data-agy-lgc-theme="light"]) .agy-lgc-native-bridge{background:radial-gradient(ellipse at center,rgba(255,255,255,0.72) 0%,rgba(15,23,42,0.08) 70%,transparent 100%);}',
].join('');

/**
 * Pure slot target resolver for both vertical (task list) and horizontal (menu bar) tracks.
 */
function resolveClosestSlot(slots = [], axis = 'vertical', coord = 0) {
  if (!Array.isArray(slots) || slots.length === 0) return null;
  let best = slots[0];
  let bestDist = Infinity;
  for (const s of slots) {
    const center = axis === 'horizontal' ? s.centerX : s.centerY;
    const d = Math.abs(center - coord);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { slot: best, dist: bestDist };
}

class NativeLiquidLensTrack {
  constructor({
    doc = document,
    win = window,
    containerEl, // Element holding the lens & bridge (position: relative / absolute)
    hitContainerEl = null, // Element receiving pointerdown/hover (defaults to containerEl)
    outerSwayEl = null, // Optional outer capsule (e.g. .agy-lgc-menubar-pill) that subtly tugs with drag
    axis = 'vertical', // 'vertical' | 'horizontal'
    getItems, // () => Array<{ id, el, isActive }>
    shouldIgnoreStart = null, // (e) => boolean
    onActivateItem = null, // (item) => void (performs real native click/switch)
    onMotion = null, // (motionLevel) => void
    hideWhenIdle = false, // true for menubar when neither hovered nor open
    useShadowDom = false, // isolate 165Hz lens/bridge style writes inside ShadowRoot (0 Light-DOM MutationRecords)
  }) {
    this.doc = doc;
    this.win = win;
    this.containerEl = containerEl;
    this.hitContainerEl = hitContainerEl || containerEl;
    this.outerSwayEl = outerSwayEl;
    this.axis = axis;
    this.getItems = getItems;
    this.shouldIgnoreStart = shouldIgnoreStart;
    this.onActivateItem = onActivateItem;
    this.onMotion = onMotion;
    this.hideWhenIdle = hideWhenIdle;
    this.useShadowDom = Boolean(useShadowDom);

    this.enabled = true;
    this.physics = {
      stretchIntensity: 115,
      inertiaIntensity: 105,
      magneticStrength: 115,
      reboundSpeed: 115,
      refractionStrength: 58,
    };

    this.shadowHostEl = null;
    this.lensEl = null;
    this.bridgeEl = null;
    this.slots = [];
    this.activeId = null;
    this.targetId = null;
    this.hoverId = null;

    this.isDragging = false;
    this.dragActivated = false;
    this._pointerId = null;
    this._startClientX = 0;
    this._startClientY = 0;
    this._lastClientX = 0;
    this._lastClientY = 0;
    this._lastPtrTs = 0;
    this._startItem = null;
    this._startSlotCenter = 0;
    this._startCrossCenter = 0;
    this._startScrollPos = 0;

    // Spring physics state (x, y, width, height)
    this._lx = 0;
    this._ly = 0;
    this._lw = 0;
    this._lh = 0;
    this._vx = 0;
    this._vy = 0;
    this._vw = 0;
    this._vh = 0;
    this._tx = 0;
    this._ty = 0;
    this._tw = 0;
    this._th = 0;
    this._hasInitializedGeom = false;

    // Velocity-stretch & light state
    this._svx = 0;
    this._svy = 0;
    this._lightAngle = 135;
    this._spotX = 50;
    this._spotY = 30;
    this._spotAlpha = 0.14;
    this._visibleAlpha = hideWhenIdle ? 0 : 1;
    this._targetVisibleAlpha = hideWhenIdle ? 0 : 1;

    // Optional outer pill gentle sway
    this._swayX = 0;
    this._swayY = 0;
    this._swayVx = 0;
    this._swayVy = 0;
    this._targetSwayX = 0;
    this._targetSwayY = 0;

    this._raf = 0;
    this._lastFrameTs = 0;
    this._lastMotionEmit = -1;
    this._abort = new AbortController();

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    this._onHoverMove = this._onHoverMove.bind(this);
    this._onHoverLeave = this._onHoverLeave.bind(this);
    this._onScroll = this._onScroll.bind(this);
    this._tick = this._tick.bind(this);

    this._mountLayers();
    this._bindEvents();
    this.syncSlots(true);
  }

  _mountLayers() {
    if (!this.containerEl) return;
    const bridge = this.doc.createElement('div');
    bridge.className = 'agy-lgc-native-bridge';
    bridge.setAttribute('data-axis', this.axis);
    bridge.setAttribute('aria-hidden', 'true');

    const lens = this.doc.createElement('div');
    lens.className = 'agy-lgc-native-lens';
    lens.setAttribute('data-axis', this.axis);
    lens.setAttribute('aria-hidden', 'true');

    const spot = this.doc.createElement('div');
    spot.className = 'agy-lgc-native-lens-spot';
    const rim = this.doc.createElement('div');
    rim.className = 'agy-lgc-native-lens-rim';
    lens.append(spot, rim);

    if (this.useShadowDom) {
      const host = this.doc.createElement('div');
      if (typeof host.attachShadow === 'function') {
        host.className = 'agy-lgc-native-lens';
        host.setAttribute('data-axis', this.axis);
        host.setAttribute('data-agy-lgc-shadow-lens', '1');
        host.setAttribute('data-agy-lgc-own', '1');
        host.setAttribute('aria-hidden', 'true');
        const sr = host.attachShadow({ mode: 'open' });
        const styleEl = this.doc.createElement('style');
        styleEl.textContent = SHADOW_LENS_CSS;
        sr.append(styleEl, bridge, lens);
        this.containerEl.insertBefore(host, this.containerEl.firstChild);
        this.shadowHostEl = host;
        this.lensEl = lens;
        this.bridgeEl = bridge;
        return;
      }
    }

    this.containerEl.insertBefore(lens, this.containerEl.firstChild);
    this.containerEl.insertBefore(bridge, this.containerEl.firstChild);
    this.lensEl = lens;
    this.bridgeEl = bridge;
  }

  _bindEvents() {
    const sig = this._abort.signal;
    this.hitContainerEl.addEventListener('pointerdown', this._onPointerDown, { passive: true, signal: sig });
    this.hitContainerEl.addEventListener('pointermove', this._onHoverMove, { passive: true, signal: sig });
    this.hitContainerEl.addEventListener('pointerleave', this._onHoverLeave, { passive: true, signal: sig });
    if (this.axis === 'vertical') {
      this.containerEl.addEventListener('scroll', this._onScroll, { passive: true, signal: sig });
    }
  }

  setOptions({ enabled, physics = null } = {}) {
    const prevEnabled = this.enabled;
    if (typeof enabled === 'boolean') this.enabled = enabled;
    if (physics && typeof physics === 'object') {
      this.physics = { ...this.physics, ...physics };
    }
    if (!this.enabled) {
      if (this.lensEl && this._lensApplied?.o !== '0') {
        this.lensEl.style.opacity = '0';
        if (this._lensApplied) this._lensApplied.o = '0';
      }
      if (this.bridgeEl && this._bridgeApplied?.o !== '0') {
        this.bridgeEl.style.opacity = '0';
        if (this._bridgeApplied) this._bridgeApplied.o = '0';
      }
      this._clearItemTargets();
    } else if (!prevEnabled || !this._hasInitializedGeom) {
      this.syncSlots(false);
    }
  }

  _measureSlots() {
    if (!this.containerEl || !this.containerEl.isConnected) {
      this.slots = [];
      this._cachedContainerRect = null;
      return;
    }
    const items = typeof this.getItems === 'function' ? this.getItems() : [];
    const cRect = this.containerEl.getBoundingClientRect();
    this._cachedContainerRect = cRect;
    if (cRect.width <= 0 || cRect.height <= 0) {
      this.slots = [];
      return;
    }
    const scrollL = this.containerEl.scrollLeft || 0;
    const scrollT = this.containerEl.scrollTop || 0;

    this.slots = items
      .filter((it) => it && it.el && it.el.isConnected)
      .map((it, index) => {
        const r = it.el.getBoundingClientRect();
        const left = r.left - cRect.left + scrollL;
        const top = r.top - cRect.top + scrollT;
        return {
          ...it,
          index,
          left,
          top,
          width: r.width,
          height: r.height,
          centerX: left + r.width * 0.5,
          centerY: top + r.height * 0.5,
        };
      })
      .filter((s) => s.width > 4 && s.height > 4);
  }

  syncSlots(immediate = false, premeasured = false, reuseGeom = false) {
    if (!this.enabled) return;
    if (!premeasured) {
      if (reuseGeom && this.slots.length > 0 && this.slots.every((s) => s.el?.isConnected)) {
        // Zero-reflow fast path for conversation-row selection switches:
        // update only `isActive` using existing cached slot geometry (0 getBoundingClientRect calls!)
        const items = typeof this.getItems === 'function' ? this.getItems() : [];
        if (items.length === this.slots.length) {
          let matched = true;
          for (let i = 0; i < items.length; i++) {
            if (items[i].el !== this.slots[i].el) {
              matched = false;
              break;
            }
          }
          if (matched) {
            for (let i = 0; i < items.length; i++) {
              this.slots[i].id = items[i].id;
              this.slots[i].isActive = items[i].isActive;
            }
          } else {
            this._measureSlots();
          }
        } else {
          this._measureSlots();
        }
      } else {
        this._measureSlots();
      }
    }
    if (this.isDragging) return;

    const activeSlot = this.slots.find((s) => s.isActive) || null;
    const hoveredSlot = this.hoverId ? this.slots.find((s) => s.id === this.hoverId) : null;
    const anchor = activeSlot || hoveredSlot || (this.hideWhenIdle ? null : this.slots[0]);

    if (activeSlot) this.activeId = activeSlot.id;

    if (!anchor) {
      const wasHidden = this._targetVisibleAlpha === 0 && this._visibleAlpha < 0.005;
      this._targetVisibleAlpha = 0;
      if (!wasHidden) this._kick();
      return;
    }

    const alreadySettled =
      !immediate &&
      this._hasInitializedGeom &&
      !this._raf &&
      Math.abs(this._lx - anchor.left) < 0.2 &&
      Math.abs(this._ly - anchor.top) < 0.2 &&
      Math.abs(this._lw - anchor.width) < 0.2 &&
      Math.abs(this._lh - anchor.height) < 0.2 &&
      Math.abs(this._visibleAlpha - 1) < 0.01 &&
      Math.abs(this._vx) < 0.5 &&
      Math.abs(this._vy) < 0.5;

    this._targetVisibleAlpha = 1;
    this._tx = anchor.left;
    this._ty = anchor.top;
    this._tw = anchor.width;
    this._th = anchor.height;

    if (alreadySettled) return;

    if (immediate || !this._hasInitializedGeom) {
      this._hasInitializedGeom = true;
      this._lx = anchor.left;
      this._ly = anchor.top;
      this._lw = anchor.width;
      this._lh = anchor.height;
      this._visibleAlpha = this._targetVisibleAlpha;
      this._applyLensDom(false);
    } else {
      this._kick();
    }
  }

  _onScroll() {
    if (!this.enabled || this.isDragging) return;
    this._cachedContainerRect = null;
    this._measureSlots();
  }

  _getContainerRect() {
    if (!this.containerEl) return null;
    if (!this._cachedContainerRect || this._cachedContainerRect.width <= 0) {
      this._cachedContainerRect = this.containerEl.getBoundingClientRect();
    }
    return this._cachedContainerRect;
  }

  _findSlotAtClient(clientX, clientY) {
    if (!this.containerEl) return null;
    const cRect = this._getContainerRect();
    if (!cRect) return null;
    const relX = clientX - cRect.left + (this.containerEl.scrollLeft || 0);
    const relY = clientY - cRect.top + (this.containerEl.scrollTop || 0);
    for (const s of this.slots) {
      if (relX >= s.left - 4 && relX <= s.left + s.width + 4 && relY >= s.top - 4 && relY <= s.top + s.height + 4) {
        return s;
      }
    }
    return null;
  }

  _onHoverMove(e) {
    if (!this.enabled || this.isDragging) return;
    if (this.slots.length === 0) this._measureSlots();
    const hit = this._findSlotAtClient(e.clientX, e.clientY);

    if (this.hideWhenIdle) {
      if (hit) {
        this.hoverId = hit.id;
        this._targetVisibleAlpha = 1;
        this._tx = hit.left;
        this._ty = hit.top;
        this._tw = hit.width;
        this._th = hit.height;
        if (!this._hasInitializedGeom) {
          this._hasInitializedGeom = true;
          this._lx = hit.left;
          this._ly = hit.top;
          this._lw = hit.width;
          this._lh = hit.height;
        }
        this._updateSpot(e.clientX, e.clientY);
        this._kick();
      } else if (!this.slots.some((s) => s.isActive)) {
        this.hoverId = null;
        this._targetVisibleAlpha = 0;
        this._kick();
      }
    } else if (hit && hit.id === this.activeId) {
      this._updateSpot(e.clientX, e.clientY);
      this._kick();
    }
  }

  _onHoverLeave() {
    this._cachedContainerRect = null;
    if (this.isDragging) return;
    this.hoverId = null;
    if (this.hideWhenIdle) {
      this.syncSlots(false);
    } else {
      if (Math.abs(this._spotAlpha - 0.14) < 0.005 && Math.abs(this._lightAngle - 135) < 0.2) return;
      this._spotAlpha = 0.14;
      this._lightAngle = 135;
      this._kick();
    }
  }

  _updateSpot(clientX, clientY) {
    if (!this.containerEl || this._lw <= 0 || this._lh <= 0) return;
    const cRect = this._getContainerRect();
    if (!cRect) return;
    const localX = clientX - cRect.left + (this.containerEl.scrollLeft || 0) - this._lx;
    const localY = clientY - cRect.top + (this.containerEl.scrollTop || 0) - this._ly;
    this._spotX = clamp((localX / this._lw) * 100, 6, 94);
    this._spotY = clamp((localY / this._lh) * 100, 10, 90);
    this._spotAlpha = this.isDragging ? 0.30 : 0.18;
  }

  _onPointerDown(e) {
    if (!this.enabled || e.button !== 0) return;
    if (typeof this.shouldIgnoreStart === 'function' && this.shouldIgnoreStart(e)) return;

    this._measureSlots();
    if (this.slots.length === 0) return;

    const hit = this._findSlotAtClient(e.clientX, e.clientY);
    if (!hit) return;

    this.isDragging = true;
    this.dragActivated = false;
    this._pointerId = e.pointerId;
    this._startClientX = e.clientX;
    this._startClientY = e.clientY;
    this._lastClientX = e.clientX;
    this._lastClientY = e.clientY;
    this._lastPtrTs = performance.now();
    this._startItem = hit;
    this.targetId = hit.id;
    this._startSlotCenter = this.axis === 'horizontal' ? hit.centerX : hit.centerY;
    this._startCrossCenter = this.axis === 'horizontal' ? hit.centerY : hit.centerX;
    this._startScrollPos =
      this.axis === 'horizontal' ? this.containerEl.scrollLeft || 0 : this.containerEl.scrollTop || 0;

    this.win.addEventListener('pointermove', this._onPointerMove, { passive: true });
    this.win.addEventListener('pointerup', this._onPointerUp, { passive: true });
    this.win.addEventListener('pointercancel', this._onPointerUp, { passive: true });
    this.win.addEventListener('blur', this._onPointerUp, { passive: true });
  }

  _onPointerMove(e) {
    if (!this.isDragging || (this._pointerId !== null && e.pointerId !== this._pointerId)) return;
    const totalDx = e.clientX - this._startClientX;
    const totalDy = e.clientY - this._startClientY;

    if (!this.dragActivated) {
      if (Math.hypot(totalDx, totalDy) < 5) return;
      this.dragActivated = true;
      this._targetVisibleAlpha = 1;
      if (!this._hasInitializedGeom && this._startItem) {
        this._hasInitializedGeom = true;
        this._lx = this._startItem.left;
        this._ly = this._startItem.top;
        this._lw = this._startItem.width;
        this._lh = this._startItem.height;
      }
      this.lensEl?.setAttribute('data-dragging', '1');
      this.containerEl?.setAttribute('data-agy-lgc-lens-dragging', '1');
    }

    const now = performance.now();
    const dt = Math.max(0.006, (now - this._lastPtrTs) / 1000);
    const vx = (e.clientX - this._lastClientX) / dt;
    const vy = (e.clientY - this._lastClientY) / dt;
    this._lastClientX = e.clientX;
    this._lastClientY = e.clientY;
    this._lastPtrTs = now;

    const stretchMult = clamp((this.physics.stretchIntensity ?? 115) / 100, 0, 2);
    const magMult = clamp((this.physics.magneticStrength ?? 115) / 100, 0, 2);

    const curScroll =
      this.axis === 'horizontal' ? this.containerEl.scrollLeft || 0 : this.containerEl.scrollTop || 0;
    const scrollDelta = curScroll - this._startScrollPos;

    // Auto-scroll left sidebar smoothly when dragging near top/bottom viewport edge
    if (this.axis === 'vertical' && this.containerEl.scrollHeight > this.containerEl.clientHeight) {
      const cr = this.containerEl.getBoundingClientRect();
      if (e.clientY < cr.top + 32) {
        this.containerEl.scrollTop -= 8;
        this._measureSlots();
      } else if (e.clientY > cr.bottom - 32) {
        this.containerEl.scrollTop += 8;
        this._measureSlots();
      }
    }

    const first = this.slots[0];
    const last = this.slots[this.slots.length - 1];
    const rawPrimary =
      this._startSlotCenter + (this.axis === 'horizontal' ? totalDx : totalDy) + scrollDelta;
    const minP = (this.axis === 'horizontal' ? first.centerX : first.centerY) - 10;
    const maxP = (this.axis === 'horizontal' ? last.centerX : last.centerY) + 10;
    const clampedP = clamp(rawPrimary, minP, maxP);

    const resolved = resolveClosestSlot(this.slots, this.axis, clampedP);
    const bestSlot = resolved?.slot || first;
    const bestDist = resolved?.dist || 0;

    const spanSize = this.axis === 'horizontal' ? bestSlot.width : bestSlot.height;
    const magPull = clamp(1 - bestDist / Math.max(36, spanSize * 1.15), 0, 1) * 0.34 * magMult;
    const bestCenter = this.axis === 'horizontal' ? bestSlot.centerX : bestSlot.centerY;
    const attractedP = clampedP + (bestCenter - clampedP) * magPull;

    if (this.axis === 'horizontal') {
      this._tx = attractedP - bestSlot.width * 0.5;
      this._ty = bestSlot.top + Math.tanh(totalDy / 32) * 5;
      this._tw = bestSlot.width;
      this._th = bestSlot.height;
      this._targetSwayX = Math.tanh(totalDx / 80) * 6 * stretchMult;
      this._targetSwayY = Math.tanh(totalDy / 60) * 2.5 * stretchMult;
    } else {
      this._tx = bestSlot.left + Math.tanh(totalDx / 38) * 10;
      this._ty = attractedP - bestSlot.height * 0.5;
      this._tw = bestSlot.width;
      this._th = bestSlot.height;
      this._targetSwayX = 0;
      this._targetSwayY = 0;
    }

    // Velocity feeds directional stretch & flowing Fresnel edge light
    this._svx += (vx * stretchMult - this._svx) * 0.36;
    this._svy += (vy * stretchMult - this._svy) * 0.36;
    if (Math.hypot(vx, vy) > 25) {
      this._lightAngle = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
    }
    this._updateSpot(e.clientX, e.clientY);

    // Highlight target item & subtle proximity liquid attraction on neighboring items
    this.targetId = bestSlot.id;
    for (const s of this.slots) {
      const isT = s.id === bestSlot.id;
      s.el.setAttribute('data-agy-lgc-lens-target', isT ? '1' : '0');
      const center = this.axis === 'horizontal' ? s.centerX : s.centerY;
      const d = Math.abs(center - attractedP);
      const prox = clamp(1 - d / Math.max(48, spanSize * 1.35), 0, 1);
      if (prox > 0.05) {
        const pull = Math.sign(attractedP - center) * prox * 2.2;
        const sc = 1 + prox * 0.025;
        s.el.style.transform =
          this.axis === 'horizontal'
            ? `translate3d(${pull.toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})`
            : `translate3d(0, ${pull.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
      } else if (s.el.style.transform) {
        s.el.style.transform = '';
      }
    }

    this._kick();
  }

  _clearItemTargets() {
    for (const s of this.slots) {
      if (!s.el || !s.el.isConnected) continue;
      s.el.removeAttribute('data-agy-lgc-lens-target');
      if (s.el.style.transform) s.el.style.transform = '';
    }
  }

  _onPointerUp() {
    if (!this.isDragging) return;
    const wasDragged = this.dragActivated;
    const startItem = this._startItem;

    this.isDragging = false;
    this.dragActivated = false;
    this._pointerId = null;

    this.win.removeEventListener('pointermove', this._onPointerMove);
    this.win.removeEventListener('pointerup', this._onPointerUp);
    this.win.removeEventListener('pointercancel', this._onPointerUp);
    this.win.removeEventListener('blur', this._onPointerUp);

    this.lensEl?.removeAttribute('data-dragging');
    this.containerEl?.removeAttribute('data-agy-lgc-lens-dragging');
    this._clearItemTargets();
    this._targetSwayX = 0;
    this._targetSwayY = 0;

    if (!wasDragged) {
      // Short click (< 5px): let native click fire untouched; glide lens smoothly to clicked slot
      if (startItem) {
        this.activeId = startItem.id;
        this._tx = startItem.left;
        this._ty = startItem.top;
        this._tw = startItem.width;
        this._th = startItem.height;
        this._kick();
      }
      return;
    }

    // Suppress accidental click on original pointerdown target right after dragging
    if (startItem?.el) {
      const suppress = (ce) => {
        ce.preventDefault();
        ce.stopPropagation();
      };
      startItem.el.addEventListener('click', suppress, { capture: true, once: true });
      this.win.setTimeout(() => startItem.el.removeEventListener('click', suppress, { capture: true }), 120);
    }

    // Carry cursor inertia into final landing prediction & smooth spring glide
    const inertia = clamp((this.physics.inertiaIntensity ?? 105) / 100, 0, 2);
    const curCenter = this.axis === 'horizontal' ? this._lx + this._lw * 0.5 : this._ly + this._lh * 0.5;
    const velAlong = this.axis === 'horizontal' ? this._svx : this._svy;
    const projected = curCenter + clamp(velAlong * 0.045 * inertia, -64, 64);

    this._vx += this._svx * 0.16 * inertia;
    this._vy += this._svy * 0.16 * inertia;

    const resolved = resolveClosestSlot(this.slots, this.axis, projected);
    const winner = resolved?.slot || this.slots.find((s) => s.id === this.targetId) || startItem;

    if (winner) {
      this._tx = winner.left;
      this._ty = winner.top;
      this._tw = winner.width;
      this._th = winner.height;
      this.activeId = winner.id;

      // Trigger real native Antigravity switch / menu open on release!
      if (winner.id !== startItem?.id || !winner.isActive) {
        // Defer 1 tick past our own click suppression on startItem
        this.win.setTimeout(() => {
          this.onActivateItem?.(winner);
        }, 0);
      }
    }

    this._spotAlpha = 0.14;
    this._lightAngle = 135;
    if (this.hideWhenIdle && !this.hoverId) {
      // Keep visible briefly for rebound settle, then syncSlots updates based on [data-popup-open]
      this.win.setTimeout(() => this.syncSlots(false), 320);
    }
    this._kick();
  }

  _kick() {
    if (!this._raf) {
      this._lastFrameTs = performance.now();
      this._raf = this.win.requestAnimationFrame(this._tick);
    }
  }

  _applyLensDom(inMotion) {
    if (!this.lensEl) return;
    const stretchMult = clamp((this.physics.stretchIntensity ?? 115) / 100, 0, 2);
    const stretched = buildLiquidStretchTransform({
      tx: this._lx,
      ty: this._ly,
      vx: this._svx + this._vx * 0.55,
      vy: this._svy + this._vy * 0.55,
      maxStretch: (this.axis === 'horizontal' ? 0.24 : 0.20) * stretchMult,
      stretchGain: 0.00024,
    });

    const w = `${Math.max(24, this._lw).toFixed(1)}px`;
    const h = `${Math.max(20, this._lh).toFixed(1)}px`;
    const o = this._visibleAlpha.toFixed(3);
    const tf =
      stretched.transform === 'none'
        ? `translate3d(${this._lx.toFixed(2)}px, ${this._ly.toFixed(2)}px, 0)`
        : stretched.transform;
    const ang = `${this._lightAngle.toFixed(1)}deg`;
    const sx = `${this._spotX.toFixed(1)}%`;
    const sy = `${this._spotY.toFixed(1)}%`;
    const sa = this._spotAlpha.toFixed(2);

    if (!this._lensApplied) this._lensApplied = {};
    const ap = this._lensApplied;
    const st = this.lensEl.style;
    if (ap.w !== w) { ap.w = w; st.width = w; }
    if (ap.h !== h) { ap.h = h; st.height = h; }
    if (ap.o !== o) { ap.o = o; st.opacity = o; }
    if (ap.tf !== tf) { ap.tf = tf; st.transform = tf; }
    if (ap.ang !== ang) { ap.ang = ang; st.setProperty('--lgc-lens-angle', ang); }
    if (ap.sx !== sx) { ap.sx = sx; st.setProperty('--lgc-lens-spot-x', sx); }
    if (ap.sy !== sy) { ap.sy = sy; st.setProperty('--lgc-lens-spot-y', sy); }
    if (ap.sa !== sa) { ap.sa = sa; st.setProperty('--lgc-lens-spot-alpha', sa); }

    if (this.outerSwayEl) {
      const swayVal =
        Math.abs(this._swayX) > 0.05 || Math.abs(this._swayY) > 0.05
          ? `translate3d(${this._swayX.toFixed(2)}px, ${this._swayY.toFixed(2)}px, 0)`
          : '';
      if (ap.sway !== swayVal) {
        ap.sway = swayVal;
        if (swayVal) {
          this.outerSwayEl.style.setProperty('--lgc-drag-transform', swayVal);
        } else {
          this.outerSwayEl.style.removeProperty('--lgc-drag-transform');
        }
      }
    }

    this._updateLiquidBridge(inMotion);
  }

  _updateLiquidBridge(inMotion) {
    if (!this._bridgeApplied) this._bridgeApplied = {};
    const bp = this._bridgeApplied;
    if (!this.bridgeEl || this.slots.length < 2 || this._visibleAlpha < 0.05) {
      if (this.bridgeEl && bp.o !== '0') {
        bp.o = '0';
        this.bridgeEl.style.opacity = '0';
      }
      return;
    }

    const lensCenter = this.axis === 'horizontal' ? this._lx + this._lw * 0.5 : this._ly + this._lh * 0.5;
    let closest = null;
    let minDist = Infinity;
    for (const s of this.slots) {
      const c = this.axis === 'horizontal' ? s.centerX : s.centerY;
      const d = Math.abs(c - lensCenter);
      if (d > 6 && d < minDist) {
        minDist = d;
        closest = s;
      }
    }

    const speed = Math.hypot(this._vx + this._svx * 0.2, this._vy + this._svy * 0.2);
    const refSize = this.axis === 'horizontal' ? this._lw : this._lh;
    if (!closest || minDist > refSize * 1.45 || (!this.isDragging && (!inMotion || speed < 22))) {
      if (bp.o !== '0') {
        bp.o = '0';
        this.bridgeEl.style.opacity = '0';
      }
      return;
    }

    const prox = clamp(1 - minDist / Math.max(36, refSize * 1.4), 0, 1);
    const bst = this.bridgeEl.style;
    if (this.axis === 'horizontal') {
      const startX = Math.min(lensCenter, closest.centerX);
      const span = Math.max(14, Math.abs(lensCenter - closest.centerX));
      const bw = `${span.toFixed(1)}px`;
      const bh = `${Math.max(18, this._lh - 2).toFixed(1)}px`;
      const btf = `translate3d(${startX.toFixed(1)}px, ${(this._ly + 1).toFixed(1)}px, 0) scaleY(${(0.7 + prox * 0.25).toFixed(2)})`;
      if (bp.w !== bw) { bp.w = bw; bst.width = bw; }
      if (bp.h !== bh) { bp.h = bh; bst.height = bh; }
      if (bp.tf !== btf) { bp.tf = btf; bst.transform = btf; }
    } else {
      const startY = Math.min(lensCenter, closest.centerY);
      const span = Math.max(14, Math.abs(lensCenter - closest.centerY));
      const bw = `${Math.max(40, this._lw - 10).toFixed(1)}px`;
      const bh = `${span.toFixed(1)}px`;
      const btf = `translate3d(${(this._lx + 5).toFixed(1)}px, ${startY.toFixed(1)}px, 0) scaleX(${(0.76 + prox * 0.20).toFixed(2)})`;
      if (bp.w !== bw) { bp.w = bw; bst.width = bw; }
      if (bp.h !== bh) { bp.h = bh; bst.height = bh; }
      if (bp.tf !== btf) { bp.tf = btf; bst.transform = btf; }
    }
    const bo = (prox * this._visibleAlpha * (this.isDragging ? 0.72 : 0.42)).toFixed(2);
    if (bp.o !== bo) { bp.o = bo; bst.opacity = bo; }
  }

  _tick(now) {
    this._raf = 0;
    const dt = clamp((now - (this._lastFrameTs || now)) / 1000, 0.004, 0.032);
    this._lastFrameTs = now;

    const reboundScale = clamp((this.physics.reboundSpeed ?? 115) / 100, 0.4, 2.2);
    const stiffness = 310 * reboundScale;
    const damping = 21.5 * Math.sqrt(reboundScale);

    // 2x substep spring physics for silky 60/120fps rebound without frame-jitter steps
    const subDt = dt * 0.5;
    for (let i = 0; i < 2; i++) {
      const ix = stepSpring(this._lx, this._vx, this._tx, stiffness, damping, subDt);
      const iy = stepSpring(this._ly, this._vy, this._ty, stiffness, damping, subDt);
      const iw = stepSpring(this._lw, this._vw, this._tw, stiffness * 1.1, damping * 1.05, subDt);
      const ih = stepSpring(this._lh, this._vh, this._th, stiffness * 1.1, damping * 1.05, subDt);
      this._lx = ix.value;
      this._ly = iy.value;
      this._lw = iw.value;
      this._lh = ih.value;
      this._vx = ix.velocity;
      this._vy = iy.velocity;
      this._vw = iw.velocity;
      this._vh = ih.velocity;

      if (this.outerSwayEl) {
        const swx = stepSpring(this._swayX, this._swayVx, this._targetSwayX, 260, 19, subDt);
        const swy = stepSpring(this._swayY, this._swayVy, this._targetSwayY, 260, 19, subDt);
        this._swayX = swx.value;
        this._swayY = swy.value;
        this._swayVx = swx.velocity;
        this._swayVy = swy.velocity;
      }
    }

    const decay = Math.exp(-(this.isDragging ? 11 : 17) * dt);
    this._svx *= decay;
    this._svy *= decay;
    this._visibleAlpha += (this._targetVisibleAlpha - this._visibleAlpha) * (1 - Math.exp(-16 * dt));

    const motionLevel = clamp(
      Math.hypot(this._vx + this._svx * 0.5, this._vy + this._svy * 0.5) / 1400,
      0,
      1.4,
    );
    if (typeof this.onMotion === 'function') {
      const q = Math.round(motionLevel * 20) / 20;
      if (q !== this._lastMotionEmit) {
        this._lastMotionEmit = q;
        this.onMotion(motionLevel, this.isDragging);
      }
    }

    this._applyLensDom(true);

    const settled =
      !this.isDragging &&
      Math.abs(this._lx - this._tx) < 0.08 &&
      Math.abs(this._ly - this._ty) < 0.08 &&
      Math.abs(this._lw - this._tw) < 0.2 &&
      Math.abs(this._lh - this._th) < 0.2 &&
      Math.abs(this._vx) < 1 &&
      Math.abs(this._vy) < 1 &&
      Math.abs(this._svx) < 6 &&
      Math.abs(this._svy) < 6 &&
      Math.abs(this._swayX) < 0.08 &&
      Math.abs(this._swayY) < 0.08 &&
      Math.abs(this._visibleAlpha - this._targetVisibleAlpha) < 0.01;

    if (!settled) {
      this._raf = this.win.requestAnimationFrame(this._tick);
    } else {
      this._lx = this._tx;
      this._ly = this._ty;
      this._lw = this._tw;
      this._lh = this._th;
      this._vx = 0;
      this._vy = 0;
      this._vw = 0;
      this._vh = 0;
      this._svx = 0;
      this._svy = 0;
      this._swayX = 0;
      this._swayY = 0;
      this._swayVx = 0;
      this._swayVy = 0;
      this._visibleAlpha = this._targetVisibleAlpha;
      this._applyLensDom(false);
      if (typeof this.onMotion === 'function' && this._lastMotionEmit !== 0) {
        this._lastMotionEmit = 0;
        this.onMotion(0, false);
      }
    }
  }

  destroy() {
    this._abort.abort();
    this.win.removeEventListener('pointermove', this._onPointerMove);
    this.win.removeEventListener('pointerup', this._onPointerUp);
    this.win.removeEventListener('pointercancel', this._onPointerUp);
    this.win.removeEventListener('blur', this._onPointerUp);
    if (this._raf) {
      this.win.cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    this._clearItemTargets();
    if (this.outerSwayEl) {
      this.outerSwayEl.style.removeProperty('--lgc-drag-transform');
    }
    this.containerEl?.removeAttribute('data-agy-lgc-lens-dragging');
    if (this.shadowHostEl && this.shadowHostEl.parentNode) {
      this.shadowHostEl.parentNode.removeChild(this.shadowHostEl);
    }
    if (this.lensEl && this.lensEl.parentNode) this.lensEl.parentNode.removeChild(this.lensEl);
    if (this.bridgeEl && this.bridgeEl.parentNode) this.bridgeEl.parentNode.removeChild(this.bridgeEl);
    this.shadowHostEl = null;
    this.lensEl = null;
    this.bridgeEl = null;
  }
}

// --- module: src/core/sizing-engine.mjs ---
// Smart Adaptive Sizing Engine for Liquid Glass Chat Input (PART 04).
// Supports both <textarea> and Antigravity [role="combobox"][contenteditable="true"].
// Every sizing slider (minHeight, maxHeight, minWidth, maxWidth, padding, fontSize, sendButtonSize, bottomOffset)
// produces smooth, immediate geometric updates.



function computeAdaptiveDimensions({
  contentHeight = 24,
  isEmpty = true,
  chromeHeight = 30,
  containerWidth = 960,
  viewportWidth = 1280,
  sizing = {},
} = {}) {
  const autoExpand = sizing.autoExpand !== false;
  const minH = Number(sizing.minHeight) || 56;
  const maxH = Math.max(minH + 24, Number(sizing.maxHeight) || 220);
  const minW = Number(sizing.minWidth) || 320;
  const maxW = Math.max(minW + 40, Number(sizing.maxWidth) || 900);
  const padY = Number(sizing.paddingY) || 12;
  const fontSize = Number(sizing.fontSize) || 15;

  const singleLineEditorH = Math.max(22, Math.round(fontSize * 1.52));
  const gapAllowance = chromeHeight > 0 ? 6 : 0;
  const editorMinH = Math.max(singleLineEditorH, minH - padY * 2 - chromeHeight - gapAllowance);
  const editorMaxH = Math.max(editorMinH + 16, maxH - padY * 2 - chromeHeight - gapAllowance);

  let targetEditorH;
  if (!autoExpand || isEmpty) {
    targetEditorH = editorMinH;
  } else {
    targetEditorH = clamp(Math.ceil(contentHeight), editorMinH, editorMaxH);
  }

  const isScrollable = autoExpand && !isEmpty && Math.ceil(contentHeight) > editorMaxH + 1;
  const isMultiline = !isEmpty && targetEditorH > singleLineEditorH + 10;
  const totalComposerH = clamp(targetEditorH + padY * 2 + chromeHeight + gapAllowance, minH, maxH);

  const gutter = viewportWidth <= 640 ? 16 : viewportWidth <= 900 ? 24 : 32;
  const available = Math.max(220, Math.min(containerWidth || viewportWidth, viewportWidth) - gutter);
  const effectiveMaxWidth = clamp(Math.min(maxW, available), Math.min(minW, available), maxW);

  return {
    editorHeight: targetEditorH,
    editorMinHeight: editorMinH,
    editorMaxHeight: editorMaxH,
    composerHeight: totalComposerH,
    effectiveMaxWidth: Math.round(effectiveMaxWidth),
    isScrollable,
    isMultiline,
  };
}

function readEditorText(editorEl) {
  if (!editorEl) return '';
  if (editorEl.tagName === 'TEXTAREA' || editorEl.tagName === 'INPUT') {
    return String(editorEl.value || '');
  }
  // Strictly avoid `.innerText` so composer mount & sizing never trigger forced synchronous layout!
  return String(editorEl.textContent || '').replace(/[\u200B\r\n]+$/g, '');
}

class AdaptiveSizingController {
  constructor({ composerEl, editorEl, footerEl = null, columnEl = null, win = window, doc = document }) {
    this.composerEl = composerEl;
    this.editorEl = editorEl;
    this.footerEl = footerEl;
    this.columnEl = columnEl || composerEl?.parentElement || null;
    this.win = win;
    this.doc = doc;
    this.config = null;

    this._abort = new AbortController();
    this._resizeObserver = null;
    this._editorObserver = null;
    this._measureRaf = 0;
    this._sendTimer = 0;
    this._prevHadText = false;
    this._savedStyles = {
      editorHeight: editorEl ? editorEl.style.height : '',
      editorMinHeight: editorEl ? editorEl.style.minHeight : '',
      editorOverflowY: editorEl ? editorEl.style.overflowY : '',
    };

    this._scheduleMeasure = this._scheduleMeasure.bind(this);
    this._onFocusIn = this._onFocusIn.bind(this);
    this._onFocusOut = this._onFocusOut.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);

    this._bindEvents();
  }

  _bindEvents() {
    const sig = this._abort.signal;
    if (this.editorEl) {
      this.editorEl.addEventListener('input', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('paste', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('cut', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('compositionend', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('keydown', this._onKeyDown, { passive: true, signal: sig });

      if (this.editorEl.tagName !== 'TEXTAREA' && typeof this.win.MutationObserver === 'function') {
        this._editorObserver = new this.win.MutationObserver(() => this._scheduleMeasure());
        this._editorObserver.observe(this.editorEl, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
    }

    if (this.composerEl) {
      this.composerEl.addEventListener('focusin', this._onFocusIn, { passive: true, signal: sig });
      this.composerEl.addEventListener('focusout', this._onFocusOut, { passive: true, signal: sig });
    }

    this.win.addEventListener('resize', this._scheduleMeasure, { passive: true, signal: sig });

    if (typeof this.win.ResizeObserver === 'function' && this.columnEl) {
      this._resizeObserver = new this.win.ResizeObserver(() => this._scheduleMeasure());
      this._resizeObserver.observe(this.columnEl);
    }
  }

  _onFocusIn() {
    this.composerEl?.setAttribute(DOM_IDS.attrFocused, '1');
  }

  _onFocusOut(e) {
    if (!this.composerEl) return;
    if (e.relatedTarget && this.composerEl.contains(e.relatedTarget)) return;
    this.composerEl.removeAttribute(DOM_IDS.attrFocused);
  }

  _onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      const hadText = readEditorText(this.editorEl).trim().length > 0;
      if (hadText) {
        this.triggerSendPulse();
        this.win.setTimeout(() => this._scheduleMeasure(), 45);
        this.win.setTimeout(() => this._scheduleMeasure(), 160);
      }
    } else if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
      this._scheduleMeasure();
    }
  }

  triggerSendPulse() {
    if (!this.composerEl || !this.config?.animation?.sendAnimation) return;
    this.composerEl.removeAttribute(DOM_IDS.attrSending);
    void this.composerEl.offsetWidth;
    this.composerEl.setAttribute(DOM_IDS.attrSending, '1');
    if (this._sendTimer) this.win.clearTimeout(this._sendTimer);
    this._sendTimer = this.win.setTimeout(() => {
      this.composerEl?.removeAttribute(DOM_IDS.attrSending);
      this._sendTimer = 0;
    }, 380);
  }

  updateConfig(config) {
    this.config = config;
    return this.measureNow();
  }

  _scheduleMeasure() {
    if (this._measureRaf) return;
    this._measureRaf = this.win.requestAnimationFrame(() => {
      this._measureRaf = 0;
      this.measureNow();
    });
  }

  _measureNaturalEditorHeight() {
    if (!this.editorEl) return 24;
    const isTextarea = this.editorEl.tagName === 'TEXTAREA';
    const prevTransition = this.editorEl.style.transition;
    const prevHeight = this.editorEl.style.height;
    const prevMinH = this.editorEl.style.minHeight;
    const prevOverflow = this.editorEl.style.overflowY;

    this.editorEl.style.transition = 'none';
    this.editorEl.style.overflowY = 'hidden';
    this.editorEl.style.minHeight = '0px';
    this.editorEl.style.height = isTextarea ? '0px' : 'auto';
    const natural = this.editorEl.scrollHeight || 24;

    this.editorEl.style.height = prevHeight;
    this.editorEl.style.minHeight = prevMinH;
    this.editorEl.style.overflowY = prevOverflow;
    if (prevHeight) void this.editorEl.offsetHeight;
    this.editorEl.style.transition = prevTransition;
    return natural;
  }

  measureNow() {
    if (!this.composerEl || !this.composerEl.isConnected || !this.config) return null;
    const sizing = this.config.sizing || {};
    const text = readEditorText(this.editorEl);
    const isEmpty = text.trim().length === 0;

    if (this._prevHadText && isEmpty) {
      this.triggerSendPulse();
    }
    this._prevHadText = !isEmpty;

    const colRect = this.columnEl?.getBoundingClientRect?.();
    // Skip transient 0px layout-stutter frames (e.g. during tab transition) so composer never jumps wildly
    if (colRect && colRect.width > 0 && colRect.width < 120) return null;
    const containerWidth = colRect && colRect.width >= 120 ? colRect.width : this.win.innerWidth || 1280;
    const viewportWidth = this.win.innerWidth || 1280;
    const footerRect = this.footerEl?.getBoundingClientRect?.();
    const chromeHeight = footerRect && footerRect.height > 0 && footerRect.height < 96 ? Math.round(footerRect.height) : 0;

    const contentHeight = isEmpty ? 0 : this._measureNaturalEditorHeight();
    const dims = computeAdaptiveDimensions({
      contentHeight,
      isEmpty,
      chromeHeight,
      containerWidth,
      viewportWidth,
      sizing,
    });

    const effMaxW = `${dims.effectiveMaxWidth}px`;
    const edMaxH = `${dims.editorMaxHeight}px`;
    const liveH = `${dims.composerHeight}px`;
    if (this.composerEl.style.getPropertyValue('--lgc-effective-max-width') !== effMaxW) {
      this.composerEl.style.setProperty('--lgc-effective-max-width', effMaxW);
    }
    if (this.composerEl.style.getPropertyValue('--lgc-editor-max-height') !== edMaxH) {
      this.composerEl.style.setProperty('--lgc-editor-max-height', edMaxH);
    }
    const rootStyle = this.doc?.documentElement?.style;
    if (rootStyle) {
      if (rootStyle.getPropertyValue('--lgc-effective-max-width') !== effMaxW) {
        rootStyle.setProperty('--lgc-effective-max-width', effMaxW);
      }
      if (rootStyle.getPropertyValue('--lgc-composer-live-h') !== liveH) {
        rootStyle.setProperty('--lgc-composer-live-h', liveH);
      }
    }

    if (this.editorEl) {
      const minH = `${dims.editorMinHeight}px`;
      const nextH = sizing.autoExpand ? `${dims.editorHeight}px` : minH;
      const nextOv = sizing.autoExpand ? (dims.isScrollable ? 'auto' : 'hidden') : 'auto';
      if (this.editorEl.style.minHeight !== minH) this.editorEl.style.minHeight = minH;
      if (this.editorEl.style.height !== nextH) this.editorEl.style.height = nextH;
      if (this.editorEl.style.overflowY !== nextOv) this.editorEl.style.overflowY = nextOv;
    }

    if (dims.isMultiline) {
      if (this.composerEl.getAttribute(DOM_IDS.attrMultiline) !== '1') {
        this.composerEl.setAttribute(DOM_IDS.attrMultiline, '1');
      }
    } else if (this.composerEl.hasAttribute(DOM_IDS.attrMultiline)) {
      this.composerEl.removeAttribute(DOM_IDS.attrMultiline);
    }

    if (dims.isScrollable) {
      if (this.composerEl.getAttribute(DOM_IDS.attrScrollable) !== '1') {
        this.composerEl.setAttribute(DOM_IDS.attrScrollable, '1');
      }
    } else if (this.composerEl.hasAttribute(DOM_IDS.attrScrollable)) {
      this.composerEl.removeAttribute(DOM_IDS.attrScrollable);
    }

    return dims;
  }

  destroy({ keepRootVars = false } = {}) {
    this._abort.abort();
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._editorObserver) {
      this._editorObserver.disconnect();
      this._editorObserver = null;
    }
    if (this._measureRaf) {
      this.win.cancelAnimationFrame(this._measureRaf);
      this._measureRaf = 0;
    }
    if (this._sendTimer) {
      this.win.clearTimeout(this._sendTimer);
      this._sendTimer = 0;
    }
    if (this.editorEl) {
      this.editorEl.style.height = this._savedStyles.editorHeight;
      this.editorEl.style.minHeight = this._savedStyles.editorMinHeight;
      this.editorEl.style.overflowY = this._savedStyles.editorOverflowY;
    }
    if (this.composerEl) {
      this.composerEl.style.removeProperty('--lgc-effective-max-width');
      this.composerEl.style.removeProperty('--lgc-editor-max-height');
      this.composerEl.removeAttribute(DOM_IDS.attrMultiline);
      this.composerEl.removeAttribute(DOM_IDS.attrFocused);
      this.composerEl.removeAttribute(DOM_IDS.attrSending);
      this.composerEl.removeAttribute(DOM_IDS.attrScrollable);
    }
    if (!keepRootVars) {
      this.doc?.documentElement?.style.removeProperty('--lgc-composer-live-h');
    }
  }
}

// --- module: src/core/session-manager.mjs ---
// Antigravity Native Conversation Discovery & Real Session Switching Bridge.
// Discovers real Antigravity sessions from [data-testid="conversation-row-sidebar"] + section headers
// and performs real switches by invoking Antigravity's native router link / conversation row click.
// Never mutates or spoofs conversation content or active states manually.

const SHORTCUT_RE = /^Ctrl\+\d+$/i;
const TIME_RE = /^(\d+\s*[mhdw]|刚刚|just now)$/i;
const BLOCK_TEXT_TAGS = new Set(['DIV', 'P', 'LI', 'BR', 'SECTION', 'HEADER', 'SPAN', 'A', 'TIME']);

/**
 * Zero-reflow line-aware text extractor (never reads `el.innerText`, which triggers forced synchronous layout!).
 */
function extractZeroReflowText(el) {
  if (!el) return '';
  const childNodes = el.childNodes;
  if (!childNodes || childNodes.length === 0) {
    return String(el.textContent || '');
  }
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (node.nodeType === 3) {
      const t = String(node.nodeValue || '').trim();
      if (t) parts.push(t);
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'SVG' || tag === 'STYLE' || tag === 'SCRIPT') return;
    if (node.getAttribute?.('aria-hidden') === 'true') return;
    if (node.hasAttribute?.('hidden')) return;
    const kids = node.childNodes;
    if (!kids || kids.length === 0) {
      const t = String(node.textContent || '').trim();
      if (t) parts.push(t);
      return;
    }
    const beforeLen = parts.length;
    for (let i = 0; i < kids.length; i++) {
      walk(kids[i]);
    }
    if (parts.length > beforeLen && BLOCK_TEXT_TAGS.has(tag)) {
      parts.push('\n');
    }
  };
  walk(el);
  return parts.join('\n');
}

/**
 * Extract clean title and time label from an Antigravity or Workbench conversation row.
 */
function parseConversationRowText(rawText = '') {
  const lines = String(rawText || '')
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let title = '';
  let timeLabel = '';
  for (const line of lines) {
    if (SHORTCUT_RE.test(line)) continue;
    if (TIME_RE.test(line)) {
      timeLabel = line;
      continue;
    }
    if (!title) {
      title = line;
    }
  }
  return {
    title: title || lines[0] || '未命名会话',
    timeLabel,
  };
}

/**
 * Pure list builder for Top (Recent + Active) and Bottom (Favorites + Recent with custom order) bars.
 */
function buildSessionLists(
  sessions = [],
  {
    favoriteIds = [],
    customOrder = [],
    maxRecentCount = 7,
    maxFavoriteCount = 5,
  } = {},
) {
  const favSet = new Set(Array.isArray(favoriteIds) ? favoriteIds : []);
  const orderMap = new Map();
  if (Array.isArray(customOrder)) {
    customOrder.forEach((id, idx) => orderMap.set(id, idx));
  }

  const normalized = [];
  const seen = new Set();
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    if (!s || !s.id || seen.has(s.id)) continue;
    seen.add(s.id);
    const isFavorite = Boolean(s.isNativePinned || favSet.has(s.id));
    normalized.push({
      ...s,
      isFavorite,
      nativeIndex: i,
    });
  }

  const activeSession = normalized.find((s) => s.isSelected) || normalized[0] || null;

  // Top bar: Recent conversations (preserving recent/running priority, always including activeSession)
  const maxRecent = Math.max(2, Number(maxRecentCount) || 7);
  let recent = normalized.slice(0, maxRecent);
  if (activeSession && !recent.some((s) => s.id === activeSession.id)) {
    recent = [...recent.slice(0, maxRecent - 1), activeSession];
  }

  // Bottom bar: Favorites + Recent, honoring customOrder if configured
  const maxFav = Math.max(1, Number(maxFavoriteCount) || 5);
  const favorites = normalized
    .filter((s) => s.isFavorite)
    .sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    })
    .slice(0, maxFav);

  const favIdsUsed = new Set(favorites.map((f) => f.id));
  const recentForBottom = normalized
    .filter((s) => !favIdsUsed.has(s.id))
    .sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    });

  // Combine favorites first, then recent up to maxRecent + favorites, keeping active session present
  const bottomLimit = maxRecent + favorites.length;
  let bottom = [...favorites, ...recentForBottom].slice(0, Math.max(maxRecent, bottomLimit));
  if (orderMap.size > 0) {
    bottom.sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    });
  }
  if (activeSession && !bottom.some((s) => s.id === activeSession.id)) {
    bottom = [...bottom.slice(0, Math.max(1, bottom.length - 1)), activeSession];
  }

  return {
    all: normalized,
    recent,
    favorites,
    bottom,
    activeSession,
  };
}

/**
 * Smart Adaptive Sizing Engine for the Floating Session Switcher Capsules (mirrors Composer AdaptiveSizingController).
 * Aligns bar width with composer effective maxWidth, smoothly compresses per-capsule width on medium screens,
 * and enters compact mode (reduced height/gap/font, hidden time badges) on narrow viewports.
 */
function computeSwitcherAdaptiveLayout({
  containerWidth = 960,
  viewportWidth = 1280,
  composerWidth = 0,
  itemCount = 4,
  hasModeButton = false,
  swConfig = {},
} = {}) {
  const adaptive = swConfig.adaptiveSizing !== false;
  const matchComposer = swConfig.matchComposerWidth !== false;
  const baseW = Math.max(88, Math.min(240, Number(swConfig.capsuleWidth) || 148));
  const baseH = Math.max(24, Math.min(48, Number(swConfig.capsuleHeight) || 32));
  const baseGap = Math.max(2, Math.min(20, Number(swConfig.capsuleGap) || 8));

  const gutter = viewportWidth <= 640 ? 16 : viewportWidth <= 900 ? 24 : 32;
  const safeAvail = Math.max(220, Math.min(containerWidth || viewportWidth, viewportWidth) - gutter);

  let barMaxWidth = safeAvail;
  if (adaptive && matchComposer && composerWidth >= 120) {
    barMaxWidth = Math.max(Math.min(160, safeAvail), Math.min(Math.round(composerWidth), safeAvail));
  }

  const compact = adaptive && (barMaxWidth < 560 || viewportWidth < 720);
  const ultraCompact = adaptive && barMaxWidth < 340;
  const capsuleHeight = ultraCompact
    ? Math.max(24, Math.round(baseH * 0.80))
    : compact
      ? Math.max(24, Math.round(baseH * 0.86))
      : baseH;
  const capsuleGap = ultraCompact
    ? Math.max(3, Math.round(baseGap * 0.5))
    : compact
      ? Math.max(4, Math.round(baseGap * 0.65))
      : baseGap;
  const fontSize = ultraCompact ? 10.5 : compact ? 11 : 12;
  const hideTimeBadges = adaptive && (compact || barMaxWidth < 720);
  const hideModeLabel = compact;

  const count = Math.max(1, Number(itemCount) || 1);
  const modeChrome = hasModeButton ? (hideModeLabel ? 32 : 68) : 0;
  const trayPad = ultraCompact ? 10 : 14;
  const innerBudget = Math.max(84, barMaxWidth - trayPad - modeChrome - Math.max(0, count - 1) * capsuleGap);

  let capsuleWidth = baseW;
  let isOverflowing = false;
  if (adaptive) {
    const minReadableW = ultraCompact ? 64 : compact ? 78 : 94;
    if (count * baseW > innerBudget) {
      const fitted = Math.floor(innerBudget / count);
      if (fitted >= minReadableW) {
        capsuleWidth = fitted;
      } else {
        capsuleWidth = Math.min(minReadableW, Math.max(58, innerBudget));
        isOverflowing = true;
      }
    }
  } else {
    isOverflowing = count * baseW > innerBudget;
  }

  const reserveHeight = capsuleHeight + (compact ? 14 : 18);

  return {
    barMaxWidth: Math.round(barMaxWidth),
    capsuleWidth: Math.round(capsuleWidth),
    capsuleHeight,
    capsuleGap,
    fontSize,
    compact,
    hideTimeBadges,
    hideModeLabel,
    reserveHeight,
    isOverflowing,
  };
}

function classifyGroup(headerText = '', isRunning = false, isNativePinned = false) {
  const t = String(headerText || '').trim();
  if (isRunning || /运行|running/i.test(t)) return { group: 'running', groupLabel: '正在运行' };
  if (isNativePinned || /置顶|pin|star|收藏/i.test(t)) return { group: 'pinned', groupLabel: '置顶会话' };
  if (/空闲|idle/i.test(t)) return { group: 'idle', groupLabel: '空闲会话' };
  if (/历史|history|archived|旧/i.test(t)) return { group: 'history', groupLabel: '历史会话' };
  return { group: 'recent', groupLabel: t || '最近会话' };
}

class SessionBridge {
  constructor({ win = window, doc = document } = {}) {
    this.win = win;
    this.doc = doc;
    this._rowMap = new Map();
    this._cachedList = [];
  }

  /**
   * Read the real conversation list directly from Antigravity's sidebar DOM (or Workbench).
   */
  scanSessions() {
    const listRoot =
      this.doc.querySelector('[data-testid="conversation-list-sidebar"]') ||
      this.doc.querySelector('.sidebar-list') ||
      this.doc;

    const nodes = Array.from(
      listRoot.querySelectorAll(
        '[data-testid="section-header"], [data-testid="conversation-row-sidebar"], [data-conv-id]',
      ),
    );

    const sessions = [];
    const seen = new Set();
    let currentHeader = '';
    const pathnameMatch = String(this.win.location?.pathname || '').match(/\/c\/([^/?#]+)/);
    const urlActiveId = pathnameMatch ? pathnameMatch[1] : null;

    this._rowMap.clear();

    for (const el of nodes) {
      if (el.getAttribute('data-testid') === 'section-header') {
        currentHeader = extractZeroReflowText(el).trim().split(/\r?\n/)[0] || '';
        continue;
      }

      const id =
        el.getAttribute('data-cascade-id') ||
        el.getAttribute('data-conv-id') ||
        el.closest?.('a[href*="/c/"]')?.getAttribute('href')?.match(/\/c\/([^/?#]+)/)?.[1] ||
        null;

      if (!id || seen.has(id)) continue;
      seen.add(id);

      const isSelected = el.getAttribute('data-selected') === 'true' || el.classList.contains('active') || id === urlActiveId;
      const isRunning = el.getAttribute('data-ag-cs-row-running') === '1';
      const isNativePinned = el.getAttribute('data-pinned') === 'true';
      const { group, groupLabel } = classifyGroup(currentHeader, isRunning, isNativePinned);
      const { title, timeLabel } = parseConversationRowText(extractZeroReflowText(el));
      const linkEl = el.querySelector?.('a[href]') || el.closest?.('a[href]') || null;
      const href = linkEl?.getAttribute?.('href') || (id.includes('-') ? `/c/${id}` : null);

      let snippet = el.getAttribute('data-subtext') || '';
      if (!snippet && isSelected) {
        const lastMsg = this.doc.querySelector('[data-testid="autoscroll-viewport"] .msg:last-of-type, .prose:last-of-type');
        const msgText = (lastMsg?.textContent || '').trim().replace(/\s+/g, ' ');
        if (msgText) snippet = msgText.slice(0, 60);
      }

      this._rowMap.set(id, { rowEl: el, linkEl, href });
      sessions.push({
        id,
        title,
        timeLabel,
        group,
        groupLabel,
        isSelected,
        isRunning,
        isNativePinned,
        href,
        snippet,
      });
    }

    if (sessions.length > 0) {
      this._cachedList = sessions;
    } else if (this._cachedList.length > 0 && urlActiveId) {
      // Preserve last discovered list if user temporarily collapsed the left sidebar
      this._cachedList = this._cachedList.map((s) => ({
        ...s,
        isSelected: s.id === urlActiveId,
      }));
      return this._cachedList;
    }

    return sessions;
  }

  /**
   * Perform a genuine Antigravity conversation switch without mutating/spoofing DOM state.
   */
  switchToSession(id) {
    if (!id) return { ok: false, reason: 'missing-id' };
    const entry = this._rowMap.get(id);

    // 1. Primary path: live Antigravity / Workbench row DOM click (triggers native router & IPC)
    if (entry?.rowEl && entry.rowEl.isConnected) {
      const target =
        entry.linkEl && entry.linkEl.isConnected
          ? entry.linkEl
          : entry.rowEl.querySelector?.('a[href], span, div') || entry.rowEl;

      // Never trigger trailing archive/kebab action buttons
      if (target && !target.closest?.('button[data-testid]')) {
        try {
          if (typeof target.click === 'function') {
            target.click();
          } else {
            target.dispatchEvent(new this.win.MouseEvent('click', { bubbles: true, cancelable: true }));
          }
          return { ok: true, method: 'native-row-click', id };
        } catch {
          /* continue to fallback */
        }
      }
    }

    // 2. Secondary path when left sidebar was collapsed: SPA route navigation (/c/<id>)
    const cached = this._cachedList.find((s) => s.id === id);
    const href = entry?.href || cached?.href;
    if (href && String(this.win.location?.pathname || '').startsWith('/c/')) {
      const nextUrl = `${href}${this.win.location.search || ''}`;
      try {
        this.win.history.pushState({}, '', nextUrl);
        this.win.dispatchEvent(new this.win.PopStateEvent('popstate'));
        return { ok: true, method: 'spa-popstate', id };
      } catch {
        /* ignore */
      }
    }

    return { ok: false, reason: 'native-row-unavailable', id };
  }
}

// --- module: src/core/text-under-detector.mjs ---
// Smart Composer Text-Underneath Detector & Input-Priority Guard.
// Detects whether chat text is visibly positioned underneath the floating Liquid Glass composer:
//   1. If the composer input contains ANY character or symbol (or active IME composition) -> ALWAYS stays normal (false).
//   2. If the composer input is empty AND visible chat text intersects the composer box -> enters ultra-transparent mode (true).
//   3. If the composer input is empty AND NO text sits underneath the composer -> stays normal (false).

const IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'CANVAS', 'IMG', 'VIDEO', 'IFRAME', 'HR', 'BR']);

const IGNORED_ANCESTOR_SELECTOR = [
  '[data-agy-lgc-composer="1"]',
  '[data-agy-lgc-switcher-root="1"]',
  '[data-agy-lgc-cc="1"]',
  '#agy-lgc-fcc-host',
  '#agy-lgc-session-top-host',
  '#agy-lgc-session-bottom-host',
  '#agy-we-backdrop-root',
  '[aria-hidden="true"]',
].join(',');

/**
 * Returns true if the composer input has ANY user-entered character or symbol
 * (including spaces, punctuation, emoji, or active IME composition).
 * Strictly avoids `.innerText` so empty-editor checks NEVER trigger forced synchronous layout!
 */
function hasComposerInputContent(editorEl, isComposing = false) {
  if (isComposing) return true;
  if (!editorEl) return false;
  if (typeof editorEl.value === 'string') {
    return editorEl.value.length > 0;
  }
  const rawText = editorEl.textContent;
  if (rawText !== null && rawText !== undefined) {
    const cleaned = String(rawText).replace(/[\u200B-\u200D\uFEFF\r\n]/g, '');
    if (cleaned.length > 0) return true;
    // Check non-text inline chips/mentions/images without touching layout
    if (typeof editorEl.querySelector === 'function') {
      return Boolean(editorEl.querySelector('img, [data-mention], [data-chip], [contenteditable="false"]'));
    }
    return false;
  }
  return false;
}

/**
 * Pure bounding-box intersection check with inner margin so 1px edge graze doesn't flicker.
 */
function rectsOverlap(a, b) {
  return a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
}

/**
 * Fast bounding-box-pruned DOM scan to check if ANY visible non-whitespace text glyph
 * inside `contentRoot` intersects `composerEl`'s screen bounding box.
 */
function detectTextUnderComposer(composerEl, doc = document, contentRoot = null, cachedComposerRect = null) {
  if (!composerEl || !composerEl.isConnected || !doc) return false;
  const cr = cachedComposerRect && cachedComposerRect.width > 0 ? cachedComposerRect : composerEl.getBoundingClientRect();
  if (cr.width < 40 || cr.height < 16) return false;

  const box = {
    left: cr.left + 6,
    right: cr.right - 6,
    top: cr.top + 4,
    bottom: cr.bottom - 4,
  };
  if (box.right <= box.left || box.bottom <= box.top) return false;

  const liveContentRoot = contentRoot && contentRoot.isConnected ? contentRoot : null;
  const convView = composerEl.closest?.('[data-testid="conversation-view"]') || null;
  const root =
    liveContentRoot ||
    convView?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
    convView ||
    doc.querySelector?.('[data-testid="autoscroll-viewport"]') ||
    doc.body;
  if (!root || !root.isConnected) return false;

  const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  const range = typeof doc.createRange === 'function' ? doc.createRange() : null;
  if (!range) return false;

  // Stack entries: { node, parentTracker } where parentTracker prunes monotonic upper off-screen siblings in O(1)
  const stack = [{ node: root, tracker: null }];
  let visited = 0;
  const MAX_NODES = 1600;

  while (stack.length > 0 && visited < MAX_NODES) {
    const entry = stack.pop();
    const node = entry.node;
    const tracker = entry.tracker;
    if (tracker && tracker.pruned) continue;
    visited += 1;
    if (!node) continue;

    if (node.nodeType === 3) {
      const val = node.nodeValue;
      if (!val || val.trim().length === 0) continue;
      const parent = node.parentElement;
      if (!parent || composerEl.contains(parent)) continue;
      try {
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          if (r.width < 2 || r.height < 2) continue;
          if (rectsOverlap(r, box)) {
            if (win) {
              const cs = win.getComputedStyle(parent);
              if (cs.visibility === 'hidden' || Number(cs.opacity) <= 0.02) continue;
            }
            return true;
          }
        }
      } catch {
        /* ignore detached range */
      }
      continue;
    }

    if (node.nodeType !== 1) continue;
    if (node === composerEl || composerEl.contains(node)) continue;
    if (IGNORED_TAGS.has(node.tagName)) continue;
    if (node.matches?.(IGNORED_ANCESTOR_SELECTOR)) continue;

    // Bounding-box prune non-root containers completely outside the composer rect
    // Also detect monotonic vertical message lists so once 6 consecutive siblings are above `box.top`,
    // upper off-screen chat history is pruned in O(1) instead of calling getBoundingClientRect thousands of times!
    if (node !== root && !node.contains(composerEl)) {
      const nr = node.getBoundingClientRect();
      if (nr.width > 0 && nr.height > 0) {
        if (nr.bottom <= box.top) {
          if (tracker) {
            if (nr.bottom <= tracker.lastBottom + 4) {
              tracker.aboveStreak += 1;
              tracker.lastBottom = nr.bottom;
              if (tracker.aboveStreak >= 6 && tracker.totalKids >= 10) {
                tracker.pruned = true;
              }
            } else {
              tracker.aboveStreak = 1;
              tracker.lastBottom = nr.bottom;
            }
          }
          continue;
        }
        if (tracker) {
          tracker.aboveStreak = 0;
        }
        if (!rectsOverlap(nr, box)) continue;
      }
    }

    // Push children forward so LIFO stack.pop() walks BOTTOM-TO-TOP (newest messages behind composer first!)
    const kids = node.childNodes;
    const childTracker = kids.length >= 10 ? { totalKids: kids.length, aboveStreak: 0, lastBottom: Infinity, pruned: false } : null;
    for (let i = 0; i < kids.length; i++) {
      stack.push({ node: kids[i], tracker: childTracker });
    }
  }

  return false;
}

/**
 * Pure decision function combining input content priority and underlying text presence.
 */
function computeComposerClearState({ enabled = true, hasInput = false, hasTextUnder = false } = {}) {
  if (!enabled) return false;
  if (hasInput) return false;
  return Boolean(hasTextUnder);
}

/**
 * Lifecycle-managed controller bound to a single composer instance.
 * Watches scroll, resize, streaming DOM updates, and user typing/IME with 0ms typing restore.
 */
class ComposerTextAwareController {
  constructor({ composerEl, editorEl, scrollEl, win = window, doc = document, onChange = null, isQuietWindow = null } = {}) {
    this.composerEl = composerEl;
    this.editorEl = editorEl || null;
    this.scrollEl = scrollEl || null;
    this.captureScrollRoot = null;
    this.win = win;
    this.doc = doc;
    this.onChange = typeof onChange === 'function' ? onChange : () => {};
    this.isQuietWindow = typeof isQuietWindow === 'function' ? isQuietWindow : null;

    this.enabled = true;
    this.paused = false;
    this.isComposing = false;
    this.active = false;
    this._raf = 0;
    this._mutTimer = 0;
    this._scrollThrottleTimer = 0;
    this._lastEvalTs = 0;
    this._cachedComposerRect = null;
    this._clearTimer = 0;
    this._pendingTarget = null;
    this._destroyed = false;
    this._editorObs = null;
    this._scrollObs = null;
    this._resizeObs = null;

    this._onInputImmediate = this._onInputImmediate.bind(this);
    this._onCompositionStart = this._onCompositionStart.bind(this);
    this._onCompositionEnd = this._onCompositionEnd.bind(this);
    this._onScrollOrLayout = this._onScrollOrLayout.bind(this);
    this._onScrollMutation = this._onScrollMutation.bind(this);

    this._bind();
  }

  _bindEditor(editorEl) {
    if (!editorEl) return;
    const evts = ['input', 'keyup', 'paste', 'cut', 'change'];
    for (const e of evts) {
      editorEl.addEventListener(e, this._onInputImmediate, { passive: true });
    }
    editorEl.addEventListener('compositionstart', this._onCompositionStart, { passive: true });
    editorEl.addEventListener('compositionupdate', this._onCompositionStart, { passive: true });
    editorEl.addEventListener('compositionend', this._onCompositionEnd, { passive: true });

    if (typeof this.win.MutationObserver === 'function') {
      this._editorObs = new this.win.MutationObserver(this._onInputImmediate);
      this._editorObs.observe(editorEl, { characterData: true, childList: true, subtree: true });
    }
  }

  _unbindEditor(editorEl) {
    if (editorEl) {
      const evts = ['input', 'keyup', 'paste', 'cut', 'change'];
      for (const e of evts) {
        editorEl.removeEventListener(e, this._onInputImmediate);
      }
      editorEl.removeEventListener('compositionstart', this._onCompositionStart);
      editorEl.removeEventListener('compositionupdate', this._onCompositionStart);
      editorEl.removeEventListener('compositionend', this._onCompositionEnd);
    }
    if (this._editorObs) {
      this._editorObs.disconnect();
      this._editorObs = null;
    }
  }

  _bindScrollRoot() {
    if (this.captureScrollRoot) {
      this.captureScrollRoot.removeEventListener('scroll', this._onScrollOrLayout, true);
      this.captureScrollRoot = null;
    }
    if (this._scrollObs) {
      this._scrollObs.disconnect();
      this._scrollObs = null;
    }
    if (this._destroyed) return;
    const convView = this.composerEl?.closest?.('[data-testid="conversation-view"]') || null;
    const capRoot = convView || this.scrollEl || null;
    if (capRoot) {
      // Capture-phase scroll listener catches ALL nested scrollers (scroll events do not bubble!)
      capRoot.addEventListener('scroll', this._onScrollOrLayout, { passive: true, capture: true });
      this.captureScrollRoot = capRoot;
    }
    const obsRoot = this.scrollEl || convView;
    if (obsRoot && typeof this.win.MutationObserver === 'function') {
      this._scrollObs = new this.win.MutationObserver(this._onScrollMutation);
      this._scrollObs.observe(obsRoot, { childList: true, subtree: true, characterData: true });
    }
  }

  _bind() {
    this._bindEditor(this.editorEl);
    this._bindScrollRoot();
    this._onResizeInvalidate = () => {
      this._cachedComposerRect = null;
      this._onScrollOrLayout();
    };
    this.win.addEventListener('resize', this._onResizeInvalidate, { passive: true });

    if (typeof this.win.ResizeObserver === 'function' && this.composerEl) {
      this._resizeObs = new this.win.ResizeObserver(this._onResizeInvalidate);
      this._resizeObs.observe(this.composerEl);
    }
  }

  setEditorEl(nextEditorEl) {
    if (nextEditorEl === this.editorEl) return;
    this._unbindEditor(this.editorEl);
    this.editorEl = nextEditorEl || null;
    if (!this._destroyed) {
      this._bindEditor(this.editorEl);
      this.evaluate(true);
    }
  }

  setEnabled(flag) {
    const next = Boolean(flag);
    if (this.enabled === next) return;
    this.enabled = next;
    if (!this.paused) this.evaluate(true);
  }

  setPaused(flag) {
    const next = Boolean(flag);
    if (this.paused === next) return;
    this.paused = next;
    if (!next && !this._destroyed) {
      this._onScrollOrLayout();
    }
  }

  setScrollEl(nextScrollEl) {
    if (nextScrollEl === this.scrollEl && this.captureScrollRoot?.isConnected) return;
    this.scrollEl = nextScrollEl || null;
    this._bindScrollRoot();
    this._onScrollOrLayout();
  }

  _ensureLiveTargets() {
    if (this._destroyed || !this.composerEl?.isConnected) return;
    if (!this.editorEl || !this.editorEl.isConnected) {
      const liveEd = this.composerEl.querySelector?.('[contenteditable="true"], textarea') || null;
      if (liveEd && liveEd !== this.editorEl) {
        this._unbindEditor(this.editorEl);
        this.editorEl = liveEd;
        this._bindEditor(liveEd);
      }
    }
    if (!this.scrollEl || !this.scrollEl.isConnected || !this.captureScrollRoot?.isConnected) {
      const convView = this.composerEl.closest?.('[data-testid="conversation-view"]') || null;
      const liveScroll =
        convView?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
        this.doc?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
        convView ||
        null;
      if (liveScroll && (liveScroll !== this.scrollEl || !this.captureScrollRoot?.isConnected)) {
        this.scrollEl = liveScroll;
        this._bindScrollRoot();
      }
    }
  }

  _onCompositionStart() {
    this.isComposing = true;
    this.evaluate(true);
  }

  _onCompositionEnd() {
    this.isComposing = false;
    this.evaluate(true);
  }

  _onInputImmediate() {
    // Immediate 0ms evaluation when user types or deletes text
    this.evaluate(true);
  }

  _onScrollMutation() {
    if (this._destroyed || this.paused || this._mutTimer) return;
    this._mutTimer = this.win.setTimeout(() => {
      this._mutTimer = 0;
      this._onScrollOrLayout();
    }, 80);
  }

  _onScrollOrLayout() {
    if (this._destroyed || this.paused || this._raf || this._scrollThrottleTimer) return;
    if (this.isQuietWindow && this.isQuietWindow()) {
      this._scrollThrottleTimer = this.win.setTimeout(() => {
        this._scrollThrottleTimer = 0;
        if (!this._destroyed && !this.paused) this._onScrollOrLayout();
      }, 240);
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = now - (this._lastEvalTs || 0);
    if (elapsed < 90) {
      this._scrollThrottleTimer = this.win.setTimeout(() => {
        this._scrollThrottleTimer = 0;
        if (!this._destroyed && !this.paused && !this._raf) {
          this._raf = this.win.requestAnimationFrame(() => {
            this._raf = 0;
            this._lastEvalTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
            this.evaluate(false);
          });
        }
      }, 90 - Math.max(0, Math.floor(elapsed)));
      return;
    }
    this._raf = this.win.requestAnimationFrame(() => {
      this._raf = 0;
      this._lastEvalTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.evaluate(false);
    });
  }

  evaluate(immediate = false) {
    if (this._destroyed || this.paused) return this.active;
    this._ensureLiveTargets();
    const hasInput = hasComposerInputContent(this.editorEl, this.isComposing);
    if (!this.enabled || hasInput) {
      this._commit(false);
      return false;
    }

    if (!this._cachedComposerRect || immediate) {
      this._cachedComposerRect = this.composerEl?.getBoundingClientRect?.() || null;
    }
    const hasTextUnder = detectTextUnderComposer(this.composerEl, this.doc, this.scrollEl, this._cachedComposerRect);
    const next = computeComposerClearState({ enabled: this.enabled, hasInput, hasTextUnder });

    if (immediate || next === this.active) {
      this._commit(next);
      return this.active;
    }

    // Non-starving 32ms hysteresis on scroll-boundary transitions:
    // - Prevents 1px edge flicker when bouncing true<->false
    // - NEVER cancels an already-pending timer for the SAME target state, so continuous wheel/inertia scrolling
    //   or rapid streaming output ALWAYS transitions cleanly within 32ms instead of starving!
    if (this._clearTimer && this._pendingTarget === next) {
      return this.active;
    }
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._pendingTarget = next;
    this._clearTimer = this.win.setTimeout(() => {
      this._clearTimer = 0;
      this._pendingTarget = null;
      if (this._destroyed || this.paused) return;
      const reInput = hasComposerInputContent(this.editorEl, this.isComposing);
      const reText = reInput ? false : detectTextUnderComposer(this.composerEl, this.doc, this.scrollEl, this._cachedComposerRect);
      this._commit(computeComposerClearState({ enabled: this.enabled, hasInput: reInput, hasTextUnder: reText }));
    }, 32);

    return this.active;
  }

  _commit(nextActive) {
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._pendingTarget = null;
    if (nextActive === this.active) return;
    this.active = nextActive;
    this.onChange(this.active);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    if (this._raf) {
      this.win.cancelAnimationFrame?.(this._raf);
      this._raf = 0;
    }
    if (this._mutTimer) {
      this.win.clearTimeout(this._mutTimer);
      this._mutTimer = 0;
    }
    if (this._scrollThrottleTimer) {
      this.win.clearTimeout(this._scrollThrottleTimer);
      this._scrollThrottleTimer = 0;
    }
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._unbindEditor(this.editorEl);
    if (this.captureScrollRoot) {
      this.captureScrollRoot.removeEventListener('scroll', this._onScrollOrLayout, true);
      this.captureScrollRoot = null;
    }
    this.win.removeEventListener('resize', this._onResizeInvalidate || this._onScrollOrLayout);
    if (this._scrollObs) this._scrollObs.disconnect();
    if (this._resizeObs) this._resizeObs.disconnect();
    if (this.active) {
      this.active = false;
      this.onChange(false);
    }
  }
}

// --- module: src/ui/settings-glass.mjs ---
// Antigravity Settings Modal — Unified 3-Tier Liquid Glass & Animation Controller.
// Zero React reparenting, zero native feature loss:
// 1. Mounts pointer-follow specular light & Fresnel rim layers on `.settings-modal-container` (Tier 1).
// 2. Mounts a draggable vertical NativeLiquidLensTrack across the Settings sidebar navigation list.
// 3. Mounts spring-sliding glass pills inside `[data-slot="toggle-group"]` segmented controls.
// 4. Plays restrained Apple-curve pane glide & staggered card cascade animations on tab switch.
// 5. Cleans up with zero DOM/observer residue when Settings closes or plugin is disabled.




const STG_OWN_ATTR = 'data-agy-lgc-own';
const STG_OPEN_ATTR = 'data-agy-lgc-settings-open';
const STG_STYLE_ID = 'agy-lgc-settings-style';
const STG_NAV_BTN_SEL = 'button[data-testid^="settings-nav-item-"], button[id^="ag-cm-host-settings-"]';

/**
 * Install per-element idempotent DOM mutation guards on Settings sidebar nodes so
 * host-patch `setAttribute` / `label.textContent` writes with unchanged values emit
 * ZERO redundant `MutationRecord`s (eliminates the 4,600-mutation/tab-switch feedback storm!).
 */
function installSettingsIdempotentDomGuard(el) {
  if (!el || el.__lgcIdempotentGuarded) return;
  try {
    el.__lgcIdempotentGuarded = true;
    if (typeof el.setAttribute === 'function' && typeof el.getAttribute === 'function') {
      const origSetAttr = el.setAttribute;
      el.setAttribute = function setAttributeIdempotent(name, value) {
        const str = String(value);
        if (this.getAttribute(name) === str) return;
        return origSetAttr.call(this, name, str);
      };
    }
    if (typeof el.removeAttribute === 'function' && typeof el.hasAttribute === 'function') {
      const origRemAttr = el.removeAttribute;
      el.removeAttribute = function removeAttributeIdempotent(name) {
        if (!this.hasAttribute(name)) return;
        return origRemAttr.call(this, name);
      };
    }
    if (typeof Element !== 'undefined') {
      const clsDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'className');
      if (clsDesc && clsDesc.get && clsDesc.set) {
        Object.defineProperty(el, 'className', {
          configurable: true,
          get() {
            return clsDesc.get.call(this);
          },
          set(val) {
            const next = val === null || val === undefined ? '' : String(val);
            if (clsDesc.get.call(this) === next) return;
            clsDesc.set.call(this, next);
          },
        });
      }
    }
    if (typeof HTMLElement !== 'undefined') {
      const hidDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
      if (hidDesc && hidDesc.get && hidDesc.set) {
        Object.defineProperty(el, 'hidden', {
          configurable: true,
          get() {
            return hidDesc.get.call(this);
          },
          set(val) {
            const next = Boolean(val);
            if (Boolean(hidDesc.get.call(this)) === next) return;
            hidDesc.set.call(this, next);
          },
        });
      }
    }
    const cl = el.classList;
    if (cl && !cl.__lgcGuarded && typeof cl.contains === 'function') {
      cl.__lgcGuarded = true;
      if (typeof cl.remove === 'function') {
        const origRemove = cl.remove;
        cl.remove = function removeIdempotent(...tokens) {
          let hasAny = false;
          for (let i = 0; i < tokens.length; i++) {
            if (this.contains(tokens[i])) {
              hasAny = true;
              break;
            }
          }
          if (!hasAny) return;
          return origRemove.apply(this, tokens);
        };
      }
      if (typeof cl.add === 'function') {
        const origAdd = cl.add;
        cl.add = function addIdempotent(...tokens) {
          let missingAny = false;
          for (let i = 0; i < tokens.length; i++) {
            if (!this.contains(tokens[i])) {
              missingAny = true;
              break;
            }
          }
          if (!missingAny) return;
          return origAdd.apply(this, tokens);
        };
      }
      if (typeof cl.toggle === 'function') {
        const origToggle = cl.toggle;
        cl.toggle = function toggleIdempotent(token, force) {
          if (force !== undefined) {
            const want = Boolean(force);
            if (this.contains(token) === want) return want;
          }
          return origToggle.apply(this, arguments);
        };
      }
    }
    const lbl = el.querySelector?.('.ag-hs-nav-label');
    if (lbl && !lbl.__lgcTextGuarded && typeof Node !== 'undefined') {
      lbl.__lgcTextGuarded = true;
      const desc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
      if (desc && desc.get && desc.set) {
        Object.defineProperty(lbl, 'textContent', {
          configurable: true,
          get() {
            return desc.get.call(this);
          },
          set(val) {
            const next = val === null || val === undefined ? '' : String(val);
            if (desc.get.call(this) === next) return;
            desc.set.call(this, next);
          },
        });
      }
    }
  } catch {
    /* ignore non-extensible mock nodes */
  }
}

/**
 * Wrap `window.AGHostSettingsNavAlign.alignHostSettingsNavTypography` with a memoized
 * signature guard so repeated host `MutationObserver` passes do NOT force 4x `getComputedStyle`
 * reflows + 96 unconditional `btn.style` writes per frame while Settings is open.
 */
function installHostSettingsNavAlignMemoizer(win = typeof window !== 'undefined' ? window : null) {
  if (!win) return () => {};
  let restored = false;
  let origFn = null;
  let patchedObj = null;

  const patchTarget = (navAlign) => {
    if (!navAlign || typeof navAlign.alignHostSettingsNavTypography !== 'function') return;
    if (navAlign.alignHostSettingsNavTypography.__lgcMemoized) return;
    origFn = navAlign.alignHostSettingsNavTypography;
    patchedObj = navAlign;

    let cachedRef = null;
    let cachedActiveRef = null;
    let cachedKey = '';
    let cachedMetrics = null;
    let cachedAt = 0;

    const wrapped = function alignHostSettingsNavTypographyMemoized(nativeRefBtn, pluginNavBtns, w = win, opts = {}) {
      const targets = Array.isArray(pluginNavBtns) ? pluginNavBtns.filter(Boolean) : [];
      if (!nativeRefBtn || !targets.length) return { applied: false, metrics: null };

      for (let i = 0; i < targets.length; i++) {
        installSettingsIdempotentDomGuard(targets[i]);
      }

      const activeRef = opts?.activeNativeRefBtn || null;
      const htmlEl = w?.document?.documentElement;
      const themeSig =
        (htmlEl?.getAttribute?.('data-agy-lgc-theme') || '') +
        '|' +
        (htmlEl?.getAttribute?.('data-ag-cs-theme') || '') +
        '|' +
        (htmlEl?.className || '');
      const key = `${nativeRefBtn.className || ''}|${activeRef?.className || ''}|${themeSig}`;
      const now = Date.now();

      if (
        cachedMetrics &&
        cachedRef === nativeRefBtn &&
        cachedActiveRef === activeRef &&
        cachedKey === key &&
        now - cachedAt < 1200 &&
        targets.every((btn) => btn.__lgcNavTypoSig === key)
      ) {
        return { applied: true, metrics: cachedMetrics };
      }

      const res = origFn.call(this, nativeRefBtn, targets, w, opts);
      if (res?.applied) {
        cachedRef = nativeRefBtn;
        cachedActiveRef = activeRef;
        cachedKey = key;
        cachedMetrics = res.metrics;
        cachedAt = now;
        for (let i = 0; i < targets.length; i++) {
          targets[i].__lgcNavTypoSig = key;
        }
      }
      return res;
    };
    wrapped.__lgcMemoized = true;
    navAlign.alignHostSettingsNavTypography = wrapped;
  };

  if (win.AGHostSettingsNavAlign) {
    patchTarget(win.AGHostSettingsNavAlign);
  } else {
    try {
      let curVal = win.AGHostSettingsNavAlign;
      Object.defineProperty(win, 'AGHostSettingsNavAlign', {
        configurable: true,
        enumerable: true,
        get() {
          return curVal;
        },
        set(v) {
          curVal = v;
          if (!restored && v) patchTarget(v);
        },
      });
    } catch {
      /* ignore */
    }
  }

  return () => {
    restored = true;
    if (patchedObj && origFn && patchedObj.alignHostSettingsNavTypography?.__lgcMemoized) {
      patchedObj.alignHostSettingsNavTypography = origFn;
    }
  };
}

function stgSafeQueryAll(root, selector) {
  if (!root || !selector) return [];
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function stgIsActiveNavButton(el) {
  if (!el) return false;
  const id = el.id || '';
  if (id.startsWith('ag-cm-host-settings-')) {
    return el.getAttribute('data-active') === 'true';
  }
  if (el.getAttribute('data-ag-hs-muted') === 'true') return false;
  if (el.closest?.('[data-ag-hs-custom-active="true"]')) return false;
  if (el.classList?.contains('bg-sidebar-secondary')) return true;
  if (el.getAttribute('aria-current') === 'page') return true;
  if (el.getAttribute('aria-selected') === 'true') return true;
  if (el.getAttribute('data-active') === 'true') return true;
  return false;
}

function stgIsActiveToggleButton(el) {
  if (!el) return false;
  if (el.getAttribute('aria-pressed') === 'true') return true;
  if (el.hasAttribute('data-pressed')) return true;
  if (el.getAttribute('aria-checked') === 'true') return true;
  if (el.getAttribute('data-state') === 'on') return true;
  return false;
}

/**
 * Base-UI Settings dialogs may remain mounted in DOM with `data-closed` / `pointer-events: none` / `opacity: 0`
 * after closing. Strictly verify the modal is actually open and interactive!
 */
function stgIsModalActuallyOpen(modalEl, win = window) {
  if (!modalEl || !modalEl.isConnected) return false;
  if (
    modalEl.hasAttribute('data-closed') ||
    modalEl.hasAttribute('hidden') ||
    modalEl.getAttribute?.('aria-hidden') === 'true'
  ) {
    return false;
  }
  const r = modalEl.getBoundingClientRect();
  if (r.width < 80 || r.height < 80) return false;
  try {
    const cs = win?.getComputedStyle?.(modalEl);
    if (cs) {
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return false;
    }
  } catch {
    /* ignore */
  }
  return true;
}

function stgFindRightPane(modalEl, sidebarEl) {
  if (!modalEl || !sidebarEl) return null;
  let cur = sidebarEl;
  while (cur && cur !== modalEl) {
    const sib = cur.nextElementSibling;
    if (sib && sib.getBoundingClientRect().width > 200) {
      return sib;
    }
    cur = cur.parentElement;
  }
  return null;
}

class SettingsGlassController {
  constructor({ win = window, doc = document, isReducedMotion = () => false, onMotion = null, onOpenChange = null } = {}) {
    this.win = win;
    this.doc = doc;
    this.isReducedMotion = isReducedMotion;
    this.onMotion = onMotion;
    this.onOpenChange = onOpenChange;

    this.modalEl = null;
    this.backdropEl = null;
    this.sidebarEl = null;
    this.sidebarWraps = [];
    this.navListEl = null;
    this.rightPaneEl = null;
    this.lightCtrl = null;
    this.navLens = null;
    this.layers = [];
    this.segmentedGroups = new Map();

    this._sidebarObs = null;
    this._rightPaneObs = null;
    this._portalObs = null;
    this._closedModalObs = null;
    this._closedModalEl = null;
    this._resizeObs = null;
    this._lastNotifiedOpen = false;
    this._activeTabId = null;
    this._segSyncRaf = 0;
    this._tabSwitchRaf = 0;
    this._enterParity = false;
    this._enterTimer = 0;
    this._animPane = null;
    this._animCards = [];
    this._internalMut = false;
    this._mouseLightEnabled = true;
    this._physics = {
      stretchIntensity: 110,
      inertiaIntensity: 95,
      magneticStrength: 135,
      reboundSpeed: 185,
      refractionStrength: 58,
    };
  }

  sync(config, opts = {}) {
    const enabled = Boolean(config?.enabled);
    this._mouseLightEnabled = opts.mouseLight !== false;
    if (opts.physics && typeof opts.physics === 'object') {
      this._physics = {
        ...this._physics,
        ...opts.physics,
        // Keep Settings nav glide snappy (~200-260ms settle) while retaining liquid stretch on drag
        reboundSpeed: Math.max(175, Number(opts.physics.reboundSpeed) || 185),
      };
    }

    const modalEl = enabled ? this.doc?.querySelector?.('.settings-modal-container') : null;
    const isActuallyOpen = Boolean(modalEl && stgIsModalActuallyOpen(modalEl, this.win));
    if (!isActuallyOpen) {
      if (this.modalEl) this.detach();
      // If Base-UI keeps the closed modal mounted in DOM, watch its open/closed attributes for 0ms re-open!
      if (enabled && modalEl && modalEl.isConnected) {
        this._watchClosedModal(modalEl);
      } else {
        this._unwatchClosedModal();
      }
      return false;
    }

    this._unwatchClosedModal();
    if (this.modalEl !== modalEl) {
      this.detach();
      this.attach(modalEl);
    } else {
      this._updateOptions();
    }
    return true;
  }

  _watchClosedModal(modalEl) {
    if (this._closedModalEl === modalEl && this._closedModalObs) return;
    this._unwatchClosedModal();
    if (!modalEl || typeof this.win.MutationObserver !== 'function') return;
    this._closedModalEl = modalEl;
    this._closedModalObs = new this.win.MutationObserver(() => {
      if (!modalEl.isConnected) {
        this._unwatchClosedModal();
        return;
      }
      if (stgIsModalActuallyOpen(modalEl, this.win)) {
        this._unwatchClosedModal();
        if (this.modalEl !== modalEl) {
          this.detach();
          this.attach(modalEl);
        }
      }
    });
    this._closedModalObs.observe(modalEl, {
      attributes: true,
      attributeFilter: ['data-open', 'data-closed', 'hidden', 'style', 'class'],
    });
  }

  _unwatchClosedModal() {
    if (this._closedModalObs) {
      this._closedModalObs.disconnect();
      this._closedModalObs = null;
    }
    this._closedModalEl = null;
  }

  _ensureSettingsStyleSheet() {
    if (!this.doc?.head) return;
    if (this.doc.getElementById(STG_STYLE_ID)) return;
    const st = this.doc.createElement('style');
    st.id = STG_STYLE_ID;
    st.setAttribute(STG_OWN_ATTR, '1');
    st.textContent = buildSettingsLiquidGlassCss();
    this.doc.head.appendChild(st);
  }

  _removeSettingsStyleSheet() {
    const st = this.doc?.getElementById?.(STG_STYLE_ID);
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  attach(modalEl) {
    if (!modalEl || !modalEl.isConnected) return;
    this.modalEl = modalEl;
    this.searchWraps = [];
    this.openMarkedEls = [];

    // Lazy-mount Settings Modal 36KB stylesheet strictly while Settings is open (0 RecalcStyle cost during chat switches!)
    this._ensureSettingsStyleSheet();

    // Locate structural references BEFORE writing DOM so we avoid forced sync layouts
    const portal = modalEl.closest?.('[data-base-ui-portal]') || modalEl.parentElement?.parentElement;
    const backdrop = portal?.querySelector?.('[data-testid="modal-backdrop"]') || null;
    const sidebarEl = modalEl.querySelector('[data-testid="settings-sidebar"]');
    const rightPaneEl = sidebarEl ? stgFindRightPane(modalEl, sidebarEl) : null;
    const bgNodes = stgSafeQueryAll(modalEl, '.bg-background');
    const tbRow = this.doc?.querySelector?.('[data-agy-lgc-titlebar-row="1"]');
    const tmb = this.doc?.querySelector?.('[data-testid="title-menu-bar"]');

    this._internalMut = true;
    installHostSettingsNavAlignMemoizer(this.win);
    if (this.doc?.documentElement) {
      this.doc.documentElement.setAttribute('data-agy-lgc-modal-open', '1');
    }
    // Scope settings-open attribute directly to titlebar/menubar nodes (ZERO <html> attribute churn!)
    for (const el of [tbRow, tmb]) {
      if (el) {
        el.setAttribute(STG_OPEN_ATTR, '1');
        this.openMarkedEls.push(el);
      }
    }
    modalEl.setAttribute('data-agy-lgc-settings-modal', '1');

    if (backdrop) {
      backdrop.setAttribute('data-agy-lgc-settings-backdrop', '1');
      this.backdropEl = backdrop;
    }

    // Mount pointer-follow light & Fresnel specular rim layers
    // Host pointer-follow light inside an open ShadowRoot so high-frequency pointermove mutations produce ZERO Light DOM mutations
    // (prevents third-party plugins' MutationObservers on `.settings-modal-container` from waking up on every mouse move!).
    this.layers = [];
    let lightTargetEl = modalEl;
    for (const cls of ['agy-lgc-light-layer', 'agy-lgc-rim-layer']) {
      let layer = modalEl.querySelector(`:scope > .${cls}`);
      if (!layer) {
        layer = this.doc.createElement('div');
        layer.className = cls;
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute(STG_OWN_ATTR, '1');
        modalEl.insertBefore(layer, modalEl.firstChild);
      }
      if (cls === 'agy-lgc-light-layer') {
        if (typeof layer.attachShadow === 'function') {
          let sr = layer.shadowRoot;
          if (!sr) {
            sr = layer.attachShadow({ mode: 'open' });
            const st = this.doc.createElement('style');
            st.textContent =
              ':host{display:block;position:absolute;inset:0;border-radius:inherit;pointer-events:none;contain:strict;}' +
              '.lgc-light-inner{position:absolute;inset:0;border-radius:inherit;pointer-events:none;contain:strict;' +
              'background:radial-gradient(420px circle at var(--lgc-mouse-x,50%) var(--lgc-mouse-y,20%),' +
              'rgba(255,255,255,calc(var(--lgc-mouse-glow-alpha,0.10) * var(--lgc-mouse-active,0) * 0.72)) 0%,transparent 70%),' +
              'radial-gradient(95% 45% at 50% 0%,rgba(255,255,255,calc(var(--lgc-ambient-alpha,0.10) * 0.75)) 0%,transparent 72%);}';
            const inner = this.doc.createElement('div');
            inner.className = 'lgc-light-inner';
            sr.append(st, inner);
          }
          layer.setAttribute('data-agy-lgc-shadow-light', '1');
          lightTargetEl = sr.querySelector('.lgc-light-inner') || layer;
        } else {
          lightTargetEl = layer;
        }
      }
      this.layers.push(layer);
    }

    // Tag inner opaque wrappers for transparent pass-through
    for (const bgEl of bgNodes) {
      bgEl.setAttribute('data-agy-lgc-settings-canvas', '1');
    }

    // Target Shadow DOM leaf .lgc-light-inner (0 Light DOM mutations on hover!)
    this.lightCtrl = new DynamicLightController(modalEl, {
      win: this.win,
      lightTargetEl,
    });
    this.lightCtrl.setEnabled(this._mouseLightEnabled && !this.isReducedMotion());

    this.sidebarEl = sidebarEl;
    this.rightPaneEl = rightPaneEl;
    this.sidebarWraps = [];
    if (this.sidebarEl) {
      installSettingsIdempotentDomGuard(this.sidebarEl);
      for (const btn of stgSafeQueryAll(this.sidebarEl, STG_NAV_BTN_SEL)) {
        installSettingsIdempotentDomGuard(btn);
      }
      let wrap = this.sidebarEl.parentElement;
      for (let i = 0; i < 3 && wrap && wrap !== modalEl; i++) {
        wrap.setAttribute('data-agy-lgc-settings-sb-wrap', '1');
        this.sidebarWraps.push(wrap);
        wrap = wrap.parentElement;
      }
      this._mountNavLens();
      this._watchSidebar();
    }
    if (this.rightPaneEl) {
      this._guardHostCustomPages();
      this._watchRightPane();
    }

    // Watch portal/ancestor removal AND Base-UI close attributes (`data-closed` / `pointer-events: none`) for instant 0ms detach.
    // Avoid `subtree: true` so React tab switches (1,000+ inner nodes) never trigger microtask `stgIsModalActuallyOpen` reflows!
    if (typeof this.win.MutationObserver === 'function') {
      this._portalObs = new this.win.MutationObserver(() => {
        if (!this.modalEl) return;
        if (!this.modalEl.isConnected) {
          this.detach();
          return;
        }
        if (!stgIsModalActuallyOpen(this.modalEl, this.win)) {
          const closedEl = this.modalEl;
          this.detach();
          if (closedEl.isConnected) this._watchClosedModal(closedEl);
        }
      });
      const ancestorTargets = new Set(
        [portal?.parentElement, portal, modalEl.parentElement].filter(Boolean),
      );
      for (const anc of ancestorTargets) {
        this._portalObs.observe(anc, { childList: true });
      }
      this._portalObs.observe(modalEl, {
        attributes: true,
        attributeFilter: ['data-closed', 'data-open', 'hidden', 'style', 'class'],
      });
    }

    this._internalMut = false;
    this._notifyOpenChange(true);

    this._activeTabId = this._detectActiveTabId();
    this._syncNavLensState(true);
    this._syncSegmentedControls(true);
    this._tagVisibleSearchInputs();
    // Single next-frame pass ensures freshly painted React controls are aligned without 120ms timer churn
    this._initSegRaf = this.win.requestAnimationFrame(() => {
      this._initSegRaf = 0;
      if (this.modalEl?.isConnected) {
        this._syncNavLensState(false);
        this._syncSegmentedControls(true);
        this._tagVisibleSearchInputs();
      }
    });

    if (typeof this.win.ResizeObserver === 'function') {
      this._resizeObs = new this.win.ResizeObserver(() => {
        if (!this.modalEl?.isConnected) {
          this.detach();
          return;
        }
        this.navLens?.syncSlots(false);
        this._scheduleSegSync(true);
      });
      this._resizeObs.observe(modalEl);
    }
  }

  _guardHostCustomPages() {
    if (!this.rightPaneEl?.isConnected) return;
    for (const sec of stgSafeQueryAll(this.rightPaneEl, 'section[id^="ag-cm-host-"]')) {
      installSettingsIdempotentDomGuard(sec);
    }
  }

  _collectUntaggedSearchWraps() {
    if (!this.rightPaneEl?.isConnected) return [];
    const inputs = stgSafeQueryAll(this.rightPaneEl, 'input[placeholder*="Search" i], input[placeholder*="搜索"]');
    const wraps = [];
    for (const inp of inputs) {
      const wrap = inp.parentElement;
      if (wrap && wrap.tagName === 'DIV' && !wrap.hasAttribute('data-agy-lgc-settings-search')) {
        wraps.push(wrap);
      }
    }
    return wraps;
  }

  _applySearchWraps(wraps) {
    if (!wraps || wraps.length === 0) return;
    this._internalMut = true;
    for (const wrap of wraps) {
      if (!wrap.hasAttribute('data-agy-lgc-settings-search')) {
        wrap.setAttribute('data-agy-lgc-settings-search', '1');
        this.searchWraps.push(wrap);
      }
    }
    this._internalMut = false;
  }

  _tagVisibleSearchInputs() {
    this._applySearchWraps(this._collectUntaggedSearchWraps());
  }

  _mountNavLens() {
    if (!this.sidebarEl) return;
    // Upper scrollable nav list holds General .. Give Feedback; bottom footer holds Account
    const firstChild = this.sidebarEl.firstElementChild;
    const hasNavButtons = Boolean(firstChild?.querySelector?.('button[data-testid^="settings-nav-item-"]'));
    const navList = hasNavButtons ? firstChild : this.sidebarEl;
    this.navListEl = navList;
    navList.setAttribute('data-agy-lgc-settings-nav-list', '1');

    const lensEnabled = !this.isReducedMotion();
    navList.setAttribute('data-agy-lgc-settings-lens', lensEnabled ? '1' : '0');

    this.navLens = new NativeLiquidLensTrack({
      doc: this.doc,
      win: this.win,
      containerEl: navList,
      hitContainerEl: navList,
      axis: 'vertical',
      hideWhenIdle: false,
      useShadowDom: true,
      getItems: () =>
        stgSafeQueryAll(navList, STG_NAV_BTN_SEL)
          .filter((el) => {
            installSettingsIdempotentDomGuard(el);
            return el.offsetWidth > 0 && el.offsetHeight > 0;
          })
          .map((el, i) => ({
            id: el.getAttribute('data-testid') || el.id || `stg-nav-${i}`,
            el,
            isActive: stgIsActiveNavButton(el),
          })),
      shouldIgnoreStart: (e) => !e.target?.closest?.(STG_NAV_BTN_SEL),
      onActivateItem: (winner) => {
        try {
          winner?.el?.click?.();
        } catch {
          /* ignore */
        }
      },
      onMotion: (level) => {
        if (typeof this.onMotion === 'function') this.onMotion('settings-nav-lens', level);
      },
    });

    // Mark lens nodes as plugin-owned so host MutationObserver never loops
    if (this.navLens.shadowHostEl) this.navLens.shadowHostEl.setAttribute(STG_OWN_ATTR, '1');
    if (this.navLens.lensEl) this.navLens.lensEl.setAttribute(STG_OWN_ATTR, '1');
    if (this.navLens.bridgeEl) this.navLens.bridgeEl.setAttribute(STG_OWN_ATTR, '1');

    this.navLens.setOptions({ enabled: lensEnabled, physics: this._physics });
  }

  _detectActiveTabId() {
    if (!this.sidebarEl) return null;
    const btns = stgSafeQueryAll(this.sidebarEl, STG_NAV_BTN_SEL);
    const active = btns.find((b) => stgIsActiveNavButton(b));
    return active?.getAttribute('data-testid') || active?.id || null;
  }

  _syncNavLensState(immediate = false, forceSlots = false, premeasured = false) {
    if (!this.navListEl || !this.navLens) return;
    const upperBtns = stgSafeQueryAll(this.navListEl, STG_NAV_BTN_SEL);
    const activeInUpper = upperBtns.some((b) => stgIsActiveNavButton(b));
    const upperChanged = this._lastActiveInUpper !== activeInUpper;
    if (upperChanged) {
      this._lastActiveInUpper = activeInUpper;
      this._internalMut = true;
      if (activeInUpper) {
        this.navListEl.removeAttribute('data-agy-lgc-lens-hidden');
      } else {
        this.navListEl.setAttribute('data-agy-lgc-lens-hidden', '1');
      }
      this._internalMut = false;
    }
    if (immediate || forceSlots || upperChanged) {
      this.navLens.syncSlots(immediate, premeasured);
    }
  }

  _watchSidebar() {
    if (!this.sidebarEl || typeof this.win.MutationObserver !== 'function') return;
    this._sidebarObs = new this.win.MutationObserver((mutations) => {
      if (this._internalMut) return;
      let navMutated = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        const t = m.target;
        if (!t || t.hasAttribute?.(STG_OWN_ATTR)) continue;
        if (m.type === 'childList') {
          for (const n of m.addedNodes) {
            if (n.nodeType === 1) {
              if (n.matches?.(STG_NAV_BTN_SEL)) installSettingsIdempotentDomGuard(n);
              for (const sub of stgSafeQueryAll(n, STG_NAV_BTN_SEL)) installSettingsIdempotentDomGuard(sub);
            }
          }
          navMutated = true;
          continue;
        }
        const tid = t.getAttribute?.('data-testid') || '';
        const id = t.id || '';
        if (tid.startsWith('settings-nav-item-') || (id.startsWith('ag-cm-host-settings-') && m.attributeName === 'data-active')) {
          installSettingsIdempotentDomGuard(t);
          navMutated = true;
          break;
        }
      }
      if (!navMutated) return;

      const nextTabId = this._detectActiveTabId();
      const tabChanged = Boolean(nextTabId && nextTabId !== this._activeTabId);
      if (tabChanged) {
        this._activeTabId = nextTabId;
      }
      if (this._tabSwitchRaf) {
        if (tabChanged) this._pendingTabAnim = true;
        return;
      }
      if (tabChanged) this._pendingTabAnim = true;
      this._tabSwitchRaf = this.win.requestAnimationFrame(() => {
        this._tabSwitchRaf = 0;
        if (!this.modalEl?.isConnected) return;
        const doAnim = Boolean(this._pendingTabAnim);
        this._pendingTabAnim = false;
        this._runTabSwitchPass(doAnim);
      });
    });
    this._sidebarObs.observe(this.sidebarEl, {
      attributes: true,
      attributeFilter: ['class', 'aria-current', 'aria-selected', 'data-active'],
      childList: true,
      subtree: true,
    });
  }

  _watchRightPane() {
    if (!this.rightPaneEl || typeof this.win.MutationObserver !== 'function') return;
    this._rightPaneObs = new this.win.MutationObserver((mutations) => {
      if (this._internalMut) return;
      let relevant = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        const t = m.target;
        if (!t || t.hasAttribute?.(STG_OWN_ATTR)) continue;
        if (typeof t.id === 'string' && t.id.startsWith('ag-cm-host-')) continue;
        if (m.type === 'attributes') {
          if (
            (m.attributeName === 'aria-pressed' ||
              m.attributeName === 'data-pressed' ||
              m.attributeName === 'data-state') &&
            t.closest?.('[data-slot="toggle-group"]')
          ) {
            relevant = true;
            break;
          }
        } else if (m.type === 'childList') {
          for (const n of m.addedNodes) {
            if (n.nodeType === 1 && !n.hasAttribute?.(STG_OWN_ATTR)) {
              if (typeof n.id === 'string' && n.id.startsWith('ag-cm-host-')) {
                installSettingsIdempotentDomGuard(n);
                continue;
              }
              if (n.matches?.('[data-slot="toggle-group"]') || n.querySelector?.('[data-slot="toggle-group"]')) {
                relevant = true;
                break;
              }
            }
          }
          if (relevant) break;
        }
      }
      if (relevant) this._scheduleSegSync(false);
    });
    this._rightPaneObs.observe(this.rightPaneEl, {
      attributes: true,
      attributeFilter: ['aria-pressed', 'data-pressed', 'data-state'],
      childList: true,
      subtree: true,
    });
  }

  _clearPrevTabAnim() {
    if (this._enterTimer) {
      this.win.clearTimeout(this._enterTimer);
      this._enterTimer = 0;
    }
    const prevPane = this._animPane;
    const prevCards = this._animCards;
    this._animPane = null;
    this._animCards = [];
    if (!prevPane && (!prevCards || prevCards.length === 0)) return;
    const prevMut = this._internalMut;
    this._internalMut = true;
    if (prevPane) {
      prevPane.classList.remove('agy-lgc-settings-pane-enter', 'agy-lgc-settings-pane-enter-b');
    }
    if (prevCards) {
      for (let i = 0; i < prevCards.length; i++) {
        const c = prevCards[i];
        c.classList.remove('agy-lgc-settings-card-enter', 'agy-lgc-settings-card-enter-b');
        c.style.removeProperty('--lgc-card-i');
      }
    }
    this._internalMut = prevMut;
  }

  _measureTabSwitchTargets() {
    if (!this.rightPaneEl || this.isReducedMotion()) return null;
    let pane = null;
    for (const c of this.rightPaneEl.children) {
      if (!c || c.hidden || c.tagName === 'BUTTON') continue;
      if (c.offsetHeight > 0 && c.offsetWidth > 0) {
        pane = c;
        break;
      }
    }
    if (!pane) return null;
    const isCustomHostPane = typeof pane.id === 'string' && pane.id.startsWith('ag-cm-host-');
    if (isCustomHostPane) installSettingsIdempotentDomGuard(pane);

    const cards = [];
    if (!isCustomHostPane) {
      const allCandidates = stgSafeQueryAll(pane, '.agy-card, [role="radio"]');
      for (let i = 0; i < allCandidates.length && cards.length < 6; i++) {
        const el = allCandidates[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0) {
          cards.push(el);
        }
      }
    }
    return { pane, cards, isCustomHostPane };
  }

  _applyTabSwitchAnim(target) {
    if (!target || !target.pane) return;
    this._clearPrevTabAnim();
    const { pane, cards } = target;

    this._enterParity = !this._enterParity;
    const paneAdd = this._enterParity ? 'agy-lgc-settings-pane-enter-b' : 'agy-lgc-settings-pane-enter';
    const paneRem = this._enterParity ? 'agy-lgc-settings-pane-enter' : 'agy-lgc-settings-pane-enter-b';
    const cardAdd = this._enterParity ? 'agy-lgc-settings-card-enter-b' : 'agy-lgc-settings-card-enter';
    const cardRem = this._enterParity ? 'agy-lgc-settings-card-enter' : 'agy-lgc-settings-card-enter-b';

    this._internalMut = true;
    pane.classList.remove(paneRem);
    pane.classList.add(paneAdd);
    for (let idx = 0; idx < cards.length; idx++) {
      const c = cards[idx];
      c.classList.remove(cardRem);
      c.style.setProperty('--lgc-card-i', String(idx));
      c.classList.add(cardAdd);
    }
    this._internalMut = false;

    this._animPane = pane;
    this._animCards = cards;
    this._enterTimer = this.win.setTimeout(() => {
      this._enterTimer = 0;
      this._clearPrevTabAnim();
    }, 520);
  }

  _animateTabSwitch() {
    this._applyTabSwitchAnim(this._measureTabSwitchTargets());
  }

  _runTabSwitchPass(doAnim) {
    this._guardHostCustomPages();

    // STRICT PHASE 1 (ALL DOM/LAYOUT READS FIRST — 0 interleaved writes -> 0 forced synchronous reflows!)
    if (this.navLens?.enabled) {
      this.navLens._measureSlots();
    }
    const animTarget = doAnim ? this._measureTabSwitchTargets() : null;
    const isCustomHostPane = Boolean(animTarget?.isCustomHostPane);
    const segMeasurement = doAnim && !isCustomHostPane ? this._measureSegmentedPlans() : null;
    const searchWraps = doAnim && !isCustomHostPane ? this._collectUntaggedSearchWraps() : [];

    // STRICT PHASE 2 (ALL DOM WRITES SECOND — zero layout reads!)
    this._syncNavLensState(false, doAnim, true);
    if (doAnim) {
      this._applyTabSwitchAnim(animTarget);
      if (segMeasurement) {
        this._applySegmentedPlans(segMeasurement, true);
      }
      this._applySearchWraps(searchWraps);
    }
  }

  _scheduleSegSync(instant = false) {
    if (this._segSyncRaf) return;
    this._segSyncRaf = this.win.requestAnimationFrame(() => {
      this._segSyncRaf = 0;
      this._syncSegmentedControls(instant);
    });
  }

  _measureSegmentedPlans() {
    if (!this.modalEl?.isConnected) return null;
    const scope = this.rightPaneEl?.isConnected ? this.rightPaneEl : this.modalEl;
    const groups = stgSafeQueryAll(scope, '[data-slot="toggle-group"]');
    const plans = [];
    for (const grp of groups) {
      const rect = grp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const buttons = stgSafeQueryAll(grp, 'button');
      const activeBtn = buttons.find((b) => stgIsActiveToggleButton(b));
      const bRect = activeBtn ? activeBtn.getBoundingClientRect() : null;
      plans.push({ grp, rect, activeBtn, bRect });
    }
    return { groups, plans };
  }

  _applySegmentedPlans(measured, instant = false) {
    if (!measured || !this.modalEl?.isConnected) return;
    const { groups, plans } = measured;
    this._internalMut = true;

    // Clean up detached groups
    for (const [grp, pill] of Array.from(this.segmentedGroups.entries())) {
      if (!grp.isConnected || !groups.includes(grp)) {
        if (pill?.parentNode) pill.parentNode.removeChild(pill);
        this.segmentedGroups.delete(grp);
      }
    }

    const reduce = this.isReducedMotion();
    const restoreTransitionPills = [];

    for (const { grp, rect, activeBtn, bRect } of plans) {
      let pill = this.segmentedGroups.get(grp);
      let isNew = false;
      if (!pill || !pill.isConnected) {
        pill = this.doc.createElement('div');
        pill.className = 'agy-lgc-seg-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.setAttribute(STG_OWN_ATTR, '1');
        grp.insertBefore(pill, grp.firstChild);
        grp.setAttribute('data-agy-lgc-seg', '1');
        this.segmentedGroups.set(grp, pill);
        isNew = true;
      }

      if (!activeBtn || !bRect) {
        if (pill.style.opacity !== '0') pill.style.opacity = '0';
        continue;
      }

      const leftPx = Math.max(2, bRect.left - rect.left);
      const widthPx = Math.max(16, bRect.width);
      const nextW = `${widthPx.toFixed(1)}px`;
      const nextTf = `translate3d(${leftPx.toFixed(1)}px, 0, 0)`;

      const noAnim = instant || isNew || reduce;
      if (noAnim) {
        pill.style.transition = 'none';
        if (!reduce) restoreTransitionPills.push(pill);
      } else if (pill.style.transition) {
        pill.style.removeProperty('transition');
      }
      if (pill.style.opacity !== '1') pill.style.opacity = '1';
      if (pill.style.width !== nextW) pill.style.width = nextW;
      if (pill.style.transform !== nextTf) pill.style.transform = nextTf;
    }
    this._internalMut = false;

    if (restoreTransitionPills.length > 0) {
      if (this._segTransitionRaf) this.win.cancelAnimationFrame(this._segTransitionRaf);
      this._segTransitionRaf = this.win.requestAnimationFrame(() => {
        this._segTransitionRaf = 0;
        this._internalMut = true;
        for (const p of restoreTransitionPills) {
          if (p.isConnected) p.style.removeProperty('transition');
        }
        this._internalMut = false;
      });
    }
  }

  _syncSegmentedControls(instant = false) {
    this._applySegmentedPlans(this._measureSegmentedPlans(), instant);
  }

  _updateOptions() {
    const reduce = this.isReducedMotion();
    this.lightCtrl?.setEnabled(this._mouseLightEnabled && !reduce);
    const lensVal = reduce ? '0' : '1';
    if (this.navListEl && this.navListEl.getAttribute('data-agy-lgc-settings-lens') !== lensVal) {
      this._internalMut = true;
      this.navListEl.setAttribute('data-agy-lgc-settings-lens', lensVal);
      this._internalMut = false;
    }
    const prevReduce = this._lastReduce;
    this._lastReduce = reduce;
    this.navLens?.setOptions({ enabled: !reduce, physics: this._physics });
    if (prevReduce !== undefined && prevReduce !== reduce) {
      this._syncNavLensState(false, true);
      this._scheduleSegSync(false);
    }
  }

  _notifyOpenChange(isOpen) {
    const next = Boolean(isOpen);
    if (this._lastNotifiedOpen === next) return;
    this._lastNotifiedOpen = next;
    if (typeof this.onOpenChange === 'function') {
      try {
        this.onOpenChange(next);
      } catch {
        /* ignore */
      }
    }
  }

  getState() {
    return {
      open: Boolean(this.modalEl?.isConnected),
      activeTab: this._activeTabId,
      hasLens: Boolean(this.navLens),
      segmentedCount: this.segmentedGroups.size,
      reducedMotion: Boolean(this.isReducedMotion()),
    };
  }

  detach() {
    if (this._segSyncRaf) {
      this.win.cancelAnimationFrame(this._segSyncRaf);
      this._segSyncRaf = 0;
    }
    if (this._tabSwitchRaf) {
      this.win.cancelAnimationFrame(this._tabSwitchRaf);
      this._tabSwitchRaf = 0;
    }
    this._pendingTabAnim = false;
    if (this._initSegRaf) {
      this.win.cancelAnimationFrame(this._initSegRaf);
      this._initSegRaf = 0;
    }
    if (this._segTransitionRaf) {
      this.win.cancelAnimationFrame(this._segTransitionRaf);
      this._segTransitionRaf = 0;
    }
    if (this._enterTimer) {
      this.win.clearTimeout(this._enterTimer);
      this._enterTimer = 0;
    }
    this._clearPrevTabAnim();
    if (this._sidebarObs) {
      this._sidebarObs.disconnect();
      this._sidebarObs = null;
    }
    if (this._rightPaneObs) {
      this._rightPaneObs.disconnect();
      this._rightPaneObs = null;
    }
    if (this._portalObs) {
      this._portalObs.disconnect();
      this._portalObs = null;
    }
    if (this._resizeObs) {
      this._resizeObs.disconnect();
      this._resizeObs = null;
    }
    if (this.navLens) {
      this.navLens.destroy();
      this.navLens = null;
    }
    if (this.lightCtrl) {
      this.lightCtrl.destroy();
      this.lightCtrl = null;
    }

    this._internalMut = true;
    this._removeSettingsStyleSheet();
    if (this.doc?.documentElement) {
      this.doc.documentElement.removeAttribute('data-agy-lgc-modal-open');
    }
    for (const el of this.openMarkedEls || []) {
      el?.removeAttribute?.(STG_OPEN_ATTR);
    }
    this.openMarkedEls = [];
    for (const el of this.searchWraps || []) {
      el?.removeAttribute?.('data-agy-lgc-settings-search');
    }
    this.searchWraps = [];
    for (const [grp, pill] of this.segmentedGroups.entries()) {
      if (pill?.parentNode) pill.parentNode.removeChild(pill);
      grp?.removeAttribute?.('data-agy-lgc-seg');
    }
    this.segmentedGroups.clear();

    for (const layer of this.layers) {
      if (layer?.parentNode) layer.parentNode.removeChild(layer);
    }
    this.layers = [];

    if (this.navListEl) {
      this.navListEl.removeAttribute('data-agy-lgc-settings-nav-list');
      this.navListEl.removeAttribute('data-agy-lgc-settings-lens');
      this.navListEl.removeAttribute('data-agy-lgc-lens-hidden');
      this.navListEl = null;
    }
    if (this.backdropEl) {
      this.backdropEl.removeAttribute('data-agy-lgc-settings-backdrop');
      this.backdropEl = null;
    }
    if (this.modalEl) {
      this.modalEl.removeAttribute('data-agy-lgc-settings-modal');
      for (const el of stgSafeQueryAll(this.modalEl, '[data-agy-lgc-settings-canvas]')) {
        el.removeAttribute('data-agy-lgc-settings-canvas');
      }
      this._lastActiveInUpper = undefined;
      this._lastReduce = undefined;
      this.modalEl = null;
    }
    for (const w of this.sidebarWraps) {
      w?.removeAttribute?.('data-agy-lgc-settings-sb-wrap');
    }
    this.sidebarWraps = [];
    this.sidebarEl = null;
    this.rightPaneEl = null;
    this._activeTabId = null;
    this._internalMut = false;
    this._notifyOpenChange(false);
  }

  destroy() {
    this._unwatchClosedModal();
    this.detach();
  }
}

// --- module: src/host/composer-adapter.mjs ---
// Global Chat Composer Adapter & Lifecycle Manager for Antigravity (PART 02 & PART 10).
// Targets `.surface-composer-card` directly in Antigravity 2.x, upgrades the bottom dock
// into a true floating glass overlay over `[data-testid="conversation-view"]`, unlocks the
// 768px width wrapper so maxWidth/minWidth work freely, and tears down with zero residue.












const PRIMARY_CARD_SEL = joinSelectors(COMPOSER_SELECTORS.primaryCard);
const CONTAINER_SEL = joinSelectors(COMPOSER_SELECTORS.container);
const SHELL_WRAP_SEL = joinSelectors(COMPOSER_SELECTORS.shellWrappers);
const EDITOR_SEL = joinSelectors(COMPOSER_SELECTORS.editor);
const FOOTER_SEL = joinSelectors(COMPOSER_SELECTORS.footer);
const SEND_SEL = joinSelectors(COMPOSER_SELECTORS.sendButton);
const ATTACH_SEL = joinSelectors(COMPOSER_SELECTORS.attachButton);
const SCROLL_SEL = joinSelectors(COMPOSER_SELECTORS.scrollViewport);
const COLUMN_SEL = joinSelectors(COMPOSER_SELECTORS.chatColumn);
const EXCLUDE_SEL = joinSelectors(COMPOSER_SELECTORS.excludeAncestors);
const SB_PANEL_SEL = joinSelectors(SIDEBAR_SELECTORS.panel);
const SB_NAV_SEL = joinSelectors(SIDEBAR_SELECTORS.navContainer);
const SB_LIST_SEL = joinSelectors(SIDEBAR_SELECTORS.convList);

function safeQueryAll(root, selector) {
  if (!root || !selector) return [];
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function safeClosest(el, selector) {
  if (!el || !selector || typeof el.closest !== 'function') return null;
  try {
    return el.closest(selector);
  } catch {
    return null;
  }
}

function isExcluded(el) {
  if (!el || !EXCLUDE_SEL) return false;
  return Boolean(safeClosest(el, EXCLUDE_SEL));
}

function isVisibleElement(el) {
  if (!el || !el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= 120 && rect.height >= 28;
}

/**
 * Resolve canonical visual composer cards in the document.
 * Always prefers `.surface-composer-card` over outer structural wrappers like `[data-testid="agent-input-box"]`
 * so Antigravity's inner card background is replaced cleanly by Liquid Glass rather than covering it!
 */
function discoverComposers(doc = document) {
  const primaryCards = safeQueryAll(doc, PRIMARY_CARD_SEL).filter(
    (el) => !isExcluded(el) && Boolean(el.querySelector(EDITOR_SEL)),
  );
  if (primaryCards.length > 0) {
    return primaryCards;
  }

  const rawMatches = safeQueryAll(doc, CONTAINER_SEL).filter((el) => !isExcluded(el));
  const withEditors = rawMatches.filter((el) => Boolean(el.querySelector(EDITOR_SEL)));

  const canonical = [];
  for (const el of withEditors) {
    // Prefer the innermost dedicated card if an outer wrapper contains another matched card
    const hasInnerCard = withEditors.some((other) => other !== el && el.contains(other));
    if (!hasInnerCard) {
      canonical.push(el);
    }
  }

  if (canonical.length === 0) {
    const editors = safeQueryAll(doc, EDITOR_SEL).filter((ed) => !isExcluded(ed) && isVisibleElement(ed));
    for (const ed of editors) {
      const card = ed.closest('form') || ed.parentElement;
      if (card && !isExcluded(card) && !canonical.includes(card) && card.querySelector('button')) {
        canonical.push(card);
      }
    }
  }

  return canonical;
}

class ComposerAdapter {
  constructor({ win = window, doc = document, onTelemetry = null, onSettingsOpenChange = null, onLayoutChange = null } = {}) {
    this.win = win;
    this.doc = doc;
    this.onTelemetry = onTelemetry;
    this.onSettingsOpenChange = onSettingsOpenChange;
    this.onLayoutChange = onLayoutChange;
    this.config = null;
    this.capabilities = detectOpticalCapabilities(win);

    this.svgHost = new SvgRefractionFilterHost(doc);
    this.envSampler = new EnvironmentSampler(win, doc);
    this.sessionBridge = new SessionBridge({ win, doc });
    this.settingsCtrl = new SettingsGlassController({
      win,
      doc,
      isReducedMotion: () => this.isReducedMotion(),
      onMotion: (key, level) => this._handleDragRefraction(key, level),
      onOpenChange: (isOpen) => {
        // Pause expensive 2400-node composer text-underneath scans while Settings modal covers the viewport!
        for (const inst of this.instances.values()) {
          inst.textAwareCtrl?.setPaused(isOpen);
        }
        if (typeof this.onSettingsOpenChange === 'function') {
          this.onSettingsOpenChange(isOpen);
        }
      },
    });

    this.instances = new Map();
    this.sidebarInstances = new Map();
    this.dragControllers = new Map();
    this._appliedRootVars = new Map();
    this._appliedRootAttrs = new Map();
    this._liveScrubPendingVars = new Map();
    this._liveScrubScopedMap = new Map();
    this._rootVarFlushTimer = 0;
    this._appliedTopbarKey = '';
    this._appliedOutlineKey = '';
    this._layoutSyncRaf = 0;
    this._menubarPill = null;
    this._menubarLens = null;
    this._menubarPopupObs = null;
    this._menubarObserver = null;
    this._baseRefractScale = 0;
    this._scrollBindings = new Map();

    this._bodyObserver = null;
    this._themeObserver = null;
    this._rescanTimer = 0;
    this._sampleTimer = 0;
    this._lastSampleTs = 0;
    this._internalMutation = false;
    this._lastTelemetry = {
      composerCount: 0,
      theme: 'dark',
      perfTier: 'quality',
      svgRefraction: false,
      envAvgRgb: [22, 23, 27],
      envLuma: 0.08,
      envSource: 'default',
    };
  }

  start(config) {
    this.config = config;
    this._ensureStyleSheet();
    this._startObservers();
    this.applyConfig(config);
  }

  _ensureStyleSheet() {
    if (!this.doc?.head) return;
    let style = this.doc.getElementById(DOM_IDS.styleTag);
    if (!style) {
      this._internalMutation = true;
      style = this.doc.createElement('style');
      style.id = DOM_IDS.styleTag;
      // Exclude 36KB Settings Modal CSS while Settings is closed (lazy-mounted on-demand by SettingsGlassController!)
      style.textContent = buildHostLiquidGlassCss({ includeSettings: false });
      this.doc.head.appendChild(style);
      this._internalMutation = false;
    }
  }

  _startObservers() {
    if (this._bodyObserver || typeof this.win.MutationObserver !== 'function') return;

    this._bodyObserver = new this.win.MutationObserver((mutations) => {
      if (this._internalMutation || !this.config?.enabled) return;
      let relevant = false;
      let sawSettingsOnly = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type !== 'childList') continue;
        const target = m.target;
        if (
          target?.id === DOM_IDS.controlCenterHost ||
          target?.id === DOM_IDS.svgHost ||
          target?.classList?.contains('agy-lgc-menubar-pill') ||
          target?.classList?.contains('agy-lgc-rim-layer') ||
          target?.classList?.contains('agy-lgc-light-layer') ||
          target?.hasAttribute?.('data-agy-lgc-ctb-own') ||
          target?.hasAttribute?.('data-agy-lgc-own')
        ) {
          continue;
        }
        // Skip internal mutations inside an already-attached Settings modal (handled by SettingsGlassController!)
        if (this.settingsCtrl?.modalEl?.isConnected && this.settingsCtrl.modalEl.contains(target)) {
          continue;
        }
        let sawSettings = false;
        for (let j = 0; j < m.addedNodes.length; j++) {
          const n = m.addedNodes[j];
          if (n.nodeType === 1 && !n.hasAttribute?.('data-agy-lgc-ctb-own') && !n.hasAttribute?.('data-agy-lgc-own')) {
            if (n.classList?.contains('settings-modal-container') || n.querySelector?.('.settings-modal-container')) {
              sawSettings = true;
              sawSettingsOnly = true;
              break;
            }
            relevant = true;
            break;
          }
        }
        if (sawSettings) {
          this._syncSettingsModal();
          continue;
        }
        if (!relevant) {
          for (let j = 0; j < m.removedNodes.length; j++) {
            const n = m.removedNodes[j];
            if (n.nodeType === 1 && !n.hasAttribute?.('data-agy-lgc-ctb-own') && !n.hasAttribute?.('data-agy-lgc-own')) {
              if (n.classList?.contains('settings-modal-container') || n.querySelector?.('.settings-modal-container')) {
                this._syncSettingsModal();
                sawSettingsOnly = true;
                break;
              }
              relevant = true;
              break;
            }
          }
        }
        if (relevant) break;
      }
      if (relevant && !sawSettingsOnly && !this.settingsCtrl?.modalEl?.isConnected) {
        this._scheduleRescan();
      }
    });

    if (this.doc.body) {
      this._bodyObserver.observe(this.doc.body, { childList: true, subtree: true });
    }

    this._themeObserver = new this.win.MutationObserver(() => {
      if (this._internalMutation || !this.config?.enabled) return;
      // Only trigger full token recompute when the detected light/dark theme actually changes!
      // Ignore unrelated class/style churn from wallpaper or third-party skins during conversation switches.
      const firstInst = this.instances.values().next().value || null;
      const nextTheme = this.envSampler.detectHostTheme(firstInst?.composerEl);
      if (this._lastComputed?.theme && nextTheme === this._lastComputed.theme) return;
      this.envSampler.invalidateCache();
      this._scheduleEnvSample(true);
    });
    const themeAttrs = ['class', 'data-ag-cs-theme', 'data-agy-theme', 'data-theme'];
    if (this.doc.documentElement) {
      this._themeObserver.observe(this.doc.documentElement, { attributes: true, attributeFilter: themeAttrs });
    }
    if (this.doc.body) {
      this._themeObserver.observe(this.doc.body, { attributes: true, attributeFilter: themeAttrs });
    }
  }

  _scheduleRescan() {
    if (this._rescanTimer) return;
    this._rescanTimer = this.win.setTimeout(() => {
      this._rescanTimer = 0;
      this.scanAndAttach();
    }, 110);
  }

  _scheduleEnvSample(immediate = false) {
    if (!this.config?.enabled) return;
    const throttleMs = this._lastTelemetry.perfTier === 'performance' ? 450 : this._lastTelemetry.perfTier === 'balanced' ? 240 : 140;
    const now = Date.now();
    if (immediate && now - this._lastSampleTs >= throttleMs) {
      this.refreshEnvironmentAndTokens();
      return;
    }
    if (this._sampleTimer) return;
    this._sampleTimer = this.win.setTimeout(() => {
      this._sampleTimer = 0;
      this.refreshEnvironmentAndTokens();
    }, immediate ? 40 : throttleMs);
  }

  _scheduleScrollEnvSample() {
    if (!this.config?.enabled || !this.config?.refraction?.environmentAware) return;
    if (this._sampleTimer || this._scrollSampleTimer) return;
    const throttleMs = this._lastTelemetry.perfTier === 'performance' ? 450 : this._lastTelemetry.perfTier === 'balanced' ? 240 : 160;
    this._scrollSampleTimer = this.win.setTimeout(() => {
      this._scrollSampleTimer = 0;
      this.refreshEnvironmentAndTokens({
        skipSessionScan: true,
        skipTextUnder: true,
        skipSidebarSync: true,
        liveScrub: true,
      });
    }, throttleMs);
  }

  _mountOpticalLayers(composerEl) {
    this._internalMutation = true;
    // Remove legacy .agy-lgc-refract-backdrop if present from earlier version
    const oldBackdrop = composerEl.querySelector(':scope > .agy-lgc-refract-backdrop');
    if (oldBackdrop) oldBackdrop.remove();

    const layers = [];
    const specs = ['agy-lgc-light-layer', 'agy-lgc-rim-layer'];
    for (const cls of specs) {
      let layer = composerEl.querySelector(`:scope > .${cls}`);
      if (!layer) {
        layer = this.doc.createElement('div');
        layer.className = cls;
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-agy-lgc-layer', cls);
        composerEl.insertBefore(layer, composerEl.firstChild);
      }
      layers.push(layer);
    }
    this._internalMutation = false;
    return layers;
  }

  /**
   * Tag outer Antigravity wrappers so:
   * 1. Intermediate shell borders/fills (`#antigravity.agentSidePanelInputBox`, `[data-testid="agent-input-box"]`) become transparent.
   * 2. Hardcoded `max-width: 768px` ancestors expand/shrink smoothly with `--lgc-max-width`.
   * 3. Non-floating bottom flex dock inside `[data-testid="conversation-view"]` floats cleanly over the scroll stream!
   */
  _tagHostHierarchy(composerEl) {
    const shellWraps = [];
    const widthHosts = [];
    let dockEl = null;
    let scrollPadEl = null;

    const convView = safeClosest(composerEl, '[data-testid="conversation-view"]');
    let cur = composerEl.parentElement;
    for (let i = 0; i < 10 && cur && cur !== this.doc.body; i++) {
      if (SHELL_WRAP_SEL && cur.matches?.(SHELL_WRAP_SEL)) {
        cur.setAttribute('data-agy-lgc-shell-wrap', '1');
        shellWraps.push(cur);
      }
      try {
        const cs = this.win.getComputedStyle(cur);
        if (cs.maxWidth && cs.maxWidth !== 'none' && cs.maxWidth.endsWith('px')) {
          cur.setAttribute('data-agy-lgc-width-host', '1');
          widthHosts.push(cur);
        }
      } catch {
        /* ignore */
      }
      if (convView && cur.parentElement === convView) {
        try {
          const pos = this.win.getComputedStyle(cur).position;
          if ((pos !== 'absolute' && pos !== 'fixed') || cur.getAttribute('data-agy-lgc-dock') === '1') {
            cur.setAttribute('data-agy-lgc-dock', '1');
            dockEl = cur;
          }
        } catch {
          /* ignore */
        }
        break;
      }
      cur = cur.parentElement;
    }

    if (convView && dockEl) {
      const scroller = this._findConversationScroller(convView, composerEl, dockEl);
      const innerContent = scroller?.firstElementChild || scroller;
      if (
        innerContent &&
        !composerEl.contains(innerContent) &&
        !innerContent.contains(composerEl) &&
        !dockEl.contains(innerContent) &&
        !innerContent.hasAttribute('contenteditable') &&
        innerContent.tagName !== 'TEXTAREA'
      ) {
        innerContent.setAttribute('data-agy-lgc-scroll-pad', '1');
        innerContent.style.setProperty(
          'padding-bottom',
          'calc(var(--lgc-composer-live-h, 108px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) + 56px)',
          'important',
        );
        scrollPadEl = innerContent;
      }
    }

    // Defensive cleanup: ensure no editor or descendant inside composer/dock ever retains stale scroll-pad styles
    for (const bad of safeQueryAll(composerEl, '[data-agy-lgc-scroll-pad], [data-agy-lgc-editor="1"], [contenteditable="true"], textarea')) {
      if (bad.hasAttribute('data-agy-lgc-scroll-pad')) bad.removeAttribute('data-agy-lgc-scroll-pad');
      if (bad.style.paddingBottom && bad.style.paddingBottom.includes('--lgc-composer-live-h')) {
        bad.style.removeProperty('padding-bottom');
      }
    }

    return { shellWraps, widthHosts, dockEl, scrollPadEl, convView };
  }

  /**
   * Locate the real conversation message scroll viewport, strictly excluding any
   * `.overflow-y-auto` wrapper inside the composer card or bottom dock (e.g. on empty/new chats).
   */
  _findConversationScroller(scopeEl, composerEl, dockEl = null) {
    const root = scopeEl || this.doc;
    if (!root) return null;
    const candidates = safeQueryAll(root, SCROLL_SEL);
    for (const el of candidates) {
      if (!el || !el.isConnected) continue;
      if (composerEl && (el === composerEl || composerEl.contains(el) || el.contains(composerEl))) continue;
      if (dockEl && (el === dockEl || dockEl.contains(el))) continue;
      if (el.hasAttribute('contenteditable') || el.tagName === 'TEXTAREA') continue;
      return el;
    }
    return null;
  }

  _attachComposer(composerEl) {
    if (this.instances.has(composerEl)) return this.instances.get(composerEl);

    const editorEl = composerEl.querySelector(EDITOR_SEL);
    const footerEl = composerEl.querySelector(FOOTER_SEL);

    this._internalMutation = true;
    const hierarchy = this._tagHostHierarchy(composerEl);
    const columnEl = hierarchy.convView || safeClosest(composerEl.parentElement, COLUMN_SEL) || composerEl.parentElement;

    composerEl.setAttribute(DOM_IDS.attrComposer, '1');
    if (editorEl) editorEl.setAttribute(DOM_IDS.attrEditor, '1');
    if (footerEl) footerEl.setAttribute(DOM_IDS.attrFooter, '1');

    const sendBtns = safeQueryAll(composerEl, SEND_SEL);
    for (const btn of sendBtns) btn.setAttribute(DOM_IDS.attrSendBtn, '1');

    const attachBtns = safeQueryAll(composerEl, ATTACH_SEL).filter((b) => !sendBtns.includes(b));
    for (const btn of attachBtns) btn.setAttribute(DOM_IDS.attrAttachBtn, '1');

    const layers = this._mountOpticalLayers(composerEl);
    this._internalMutation = false;

    const sizingCtrl = new AdaptiveSizingController({
      composerEl,
      editorEl,
      footerEl,
      columnEl,
      win: this.win,
      doc: this.doc,
    });

    const lightCtrl = new DynamicLightController(composerEl, this.win);
    if (layers[0]) lightCtrl.setLightTarget(layers[0]);

    const scrollEl =
      this._findConversationScroller(columnEl, composerEl, hierarchy.dockEl) ||
      this._findConversationScroller(this.doc, composerEl, hierarchy.dockEl);
    if (scrollEl && !this._scrollBindings.has(scrollEl)) {
      const onScroll = () => this._scheduleScrollEnvSample();
      scrollEl.addEventListener('scroll', onScroll, { passive: true });
      this._scrollBindings.set(scrollEl, onScroll);
    }

    const inst = {
      composerEl,
      editorEl,
      footerEl,
      columnEl,
      scrollEl,
      sendBtns,
      attachBtns,
      layers,
      hierarchy,
      sizingCtrl,
      lightCtrl,
      textAwareCtrl: null,
      _normalBackdrop: '',
      _normalBg: '',
    };

    inst.textAwareCtrl = new ComposerTextAwareController({
      composerEl,
      editorEl,
      scrollEl,
      win: this.win,
      doc: this.doc,
      onChange: (active) => this._applyComposerClearState(inst, active),
      isQuietWindow: () => performance.now() < (this._switchQuietUntil || 0),
    });

    this.instances.set(composerEl, inst);
    if (this.config) {
      sizingCtrl.updateConfig(this.config);
      inst.textAwareCtrl.setEnabled(this.config.material?.smartTextTransparency !== false);
    }
    return inst;
  }

  _applyComposerClearState(inst, isTextUnder) {
    if (!inst?.composerEl || !inst.composerEl.isConnected) return;
    const nextAttr = isTextUnder ? '1' : '0';
    const nextBd = isTextUnder ? 'blur(0px) saturate(100%)' : inst._normalBackdrop;
    const nextBg = isTextUnder
      ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(20, 21, 25, 0.02) 100%)'
      : inst._normalBg;
    if (inst._appliedClearAttr === nextAttr && inst._appliedBd === nextBd && inst._appliedBg === nextBg) return;
    inst._appliedClearAttr = nextAttr;
    inst._appliedBd = nextBd;
    inst._appliedBg = nextBg;
    this._internalMutation = true;
    inst.composerEl.setAttribute(DOM_IDS.attrTextUnder, nextAttr);
    if (nextBd) {
      inst.composerEl.style.setProperty('backdrop-filter', nextBd, 'important');
      inst.composerEl.style.setProperty('-webkit-backdrop-filter', nextBd, 'important');
    }
    if (nextBg) {
      inst.composerEl.style.setProperty('background-image', nextBg, 'important');
    }
    this._internalMutation = false;
  }

  _detachComposer(composerEl, { keepRootVars = false } = {}) {
    const inst = this.instances.get(composerEl);
    if (!inst) return;
    inst.textAwareCtrl?.destroy();
    inst.sizingCtrl.destroy({ keepRootVars });
    inst.lightCtrl.destroy();

    this._internalMutation = true;
    inst.composerEl.removeAttribute(DOM_IDS.attrTextUnder);
    inst.composerEl.style.removeProperty('backdrop-filter');
    inst.composerEl.style.removeProperty('-webkit-backdrop-filter');
    inst.composerEl.style.removeProperty('background-color');
    inst.composerEl.style.removeProperty('background-image');
    inst.composerEl.style.removeProperty('border-radius');
    inst.composerEl.style.removeProperty('box-shadow');
    inst.composerEl.style.removeProperty('border');
    composerEl.removeAttribute(DOM_IDS.attrComposer);
    if (inst.editorEl) inst.editorEl.removeAttribute(DOM_IDS.attrEditor);
    if (inst.footerEl) inst.footerEl.removeAttribute(DOM_IDS.attrFooter);
    for (const b of inst.sendBtns) b.removeAttribute(DOM_IDS.attrSendBtn);
    for (const b of inst.attachBtns) b.removeAttribute(DOM_IDS.attrAttachBtn);
    for (const w of inst.hierarchy.shellWraps) w.removeAttribute('data-agy-lgc-shell-wrap');
    for (const w of inst.hierarchy.widthHosts) w.removeAttribute('data-agy-lgc-width-host');
    if (inst.hierarchy.dockEl) inst.hierarchy.dockEl.removeAttribute('data-agy-lgc-dock');
    if (inst.hierarchy.scrollPadEl) {
      inst.hierarchy.scrollPadEl.removeAttribute('data-agy-lgc-scroll-pad');
      inst.hierarchy.scrollPadEl.style.removeProperty('padding-bottom');
    }
    for (const layer of inst.layers) {
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    }
    this._internalMutation = false;
    this.instances.delete(composerEl);
  }

  scanAndAttach() {
    if (!this.config?.enabled) {
      this._detachAllComposers();
      this._detachAllSidebars();
      return;
    }

    for (const [el] of this.instances) {
      if (!el.isConnected) {
        this._detachComposer(el, { keepRootVars: true });
      }
    }

    for (const [el] of this.sidebarInstances) {
      if (!el.isConnected) {
        this._detachSidebar(el);
      }
    }

    for (const [scrollEl, fn] of this._scrollBindings) {
      if (!scrollEl.isConnected) {
        scrollEl.removeEventListener('scroll', fn);
        this._scrollBindings.delete(scrollEl);
      }
    }

    const found = discoverComposers(this.doc);
    let added = false;
    for (const el of found) {
      if (!this.instances.has(el)) {
        this._attachComposer(el);
        added = true;
      }
    }

    // Left Sidebar Unified Liquid Glass Attachment (skip 40+ isVisibleElement rect reads when already attached!)
    if (this.config.sidebar?.enabled !== false) {
      if (this.sidebarInstances.size === 0) {
        const sbPanels = safeQueryAll(this.doc, SB_PANEL_SEL).filter(
          (el) => !isExcluded(el) && isVisibleElement(el) && (el.querySelector(SB_NAV_SEL) || el.querySelector(SB_LIST_SEL)),
        );
        for (const panelEl of sbPanels) {
          const hasOuterPanel = sbPanels.some((other) => other !== panelEl && panelEl.contains(other));
          if (!hasOuterPanel && !this.sidebarInstances.has(panelEl)) {
            this._attachSidebar(panelEl);
            added = true;
          }
        }
      }
    } else {
      this._detachAllSidebars();
    }

    if (this.config.sidebar?.enabled !== false) {
      if (!this._menubarPill?.isConnected || !this._menubarLens || !this._menubarSlots?.length) {
        this._ensureMenubarPill();
      }
      this._syncSidebarDragControllers();
    } else {
      this._detachMenubarPill();
      this._detachAllDragItems();
    }

    if (!this._sbTopbarEl?.isConnected || !this._sbTopbarResizeObs) {
      this._ensureSidebarTopbarAlignment();
    }
    if (!this._outlineBtnEl?.isConnected || !this._outlineResizeObs || (this._convNavWrapEl && !this._convNavWrapEl.isConnected)) {
      this._ensureOutlineTriggerPosition();
    }
    if (!this._navToolbarEl?.isConnected || !this._navHeaderEl?.isConnected) {
      this._ensureTopNavigationBar();
    }
    this._syncSettingsModal();

    // Re-sync dynamically mounted footer buttons & heal stale scrollEl/editorEl after conversation switches!
    const settingsOpen = Boolean(this.settingsCtrl?.modalEl?.isConnected);
    let scrollRebound = false;
    for (const inst of this.instances.values()) {
      const currentSend = safeQueryAll(inst.composerEl, SEND_SEL);
      for (const b of currentSend) {
        if (!b.hasAttribute(DOM_IDS.attrSendBtn)) {
          b.setAttribute(DOM_IDS.attrSendBtn, '1');
          inst.sendBtns.push(b);
        }
      }
      if (inst.textAwareCtrl) {
        // Defensive unpause so text-under detection can never stay stuck paused after Settings closes
        if (!settingsOpen && inst.textAwareCtrl.paused) {
          inst.textAwareCtrl.setPaused(false);
        }
        // Rebind editorEl if React replaced the contenteditable node on conversation switch
        if (!inst.editorEl || !inst.editorEl.isConnected) {
          const nextEd = inst.composerEl.querySelector?.(EDITOR_SEL) || null;
          if (nextEd && nextEd !== inst.editorEl) {
            inst.editorEl = nextEd;
            nextEd.setAttribute(DOM_IDS.attrEditor, '1');
            inst.textAwareCtrl.setEditorEl(nextEd);
          }
        }
        // Rebind scrollEl if React mounted a new conversation viewport while reusing the composer card
        const nextScrollEl =
          this._findConversationScroller(inst.columnEl, inst.composerEl, inst.hierarchy?.dockEl) ||
          this._findConversationScroller(this.doc, inst.composerEl, inst.hierarchy?.dockEl);
        if (nextScrollEl && nextScrollEl !== inst.scrollEl) {
          inst.scrollEl = nextScrollEl;
          inst.textAwareCtrl.setScrollEl(nextScrollEl);
          scrollRebound = true;
        }
      }
    }

    if (!this._lastComputed) {
      this.refreshEnvironmentAndTokens();
    } else if (added) {
      // Fast-apply cached optical tokens directly to newly mounted composer/sidebar (0 <html> writes, 0 GPU readbacks!)
      this._fastApplyCachedOptics();
      if (!settingsOpen) this._scheduleDeferredSwitchSync(260);
    } else if (!settingsOpen) {
      this._scheduleDeferredSwitchSync(scrollRebound ? 240 : 180);
    }
  }

  _fastApplyCachedOptics() {
    const computed = this._lastComputed;
    if (!computed) return;
    const normalBackdrop = computed.vars['--lgc-g1-backdrop'];
    const normalBg = `${computed.vars['--lgc-g1-bg']}, linear-gradient(90deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.instances.values()) {
      inst.lightCtrl.setEnabled(computed.perf.enableMouseLight);
      inst._normalBackdrop = normalBackdrop;
      inst._normalBg = normalBg;
      if (inst.composerEl.style.backgroundColor !== 'transparent') {
        inst.composerEl.style.setProperty('background-color', 'transparent', 'important');
      }
      this._applyComposerClearState(inst, Boolean(inst.textAwareCtrl?.active));
      const isMulti = inst.composerEl.getAttribute(DOM_IDS.attrMultiline) === '1';
      const nextRadius = isMulti ? computed.vars['--lgc-radius-expanded'] : computed.vars['--lgc-radius'];
      if (inst._appliedRadius !== nextRadius) {
        inst._appliedRadius = nextRadius;
        inst.composerEl.style.setProperty('border-radius', nextRadius, 'important');
      }
    }
    const swCfg = this.config?.sessionSwitcher || {};
    const sbDragEnabled =
      this.config?.sidebar?.enabled !== false &&
      this.config?.sidebar?.dragStretchEnabled !== false &&
      !computed.perf.reduceMotion;
    const sbDragScale = (this.config?.sidebar?.dragStretchIntensity ?? 115) / 100;
    const sbLensOn = this.config?.sidebar?.enabled !== false && swCfg.sidebarLensEnabled !== false && !computed.perf.reduceMotion;
    const lensPhysics = {
      stretchIntensity: swCfg.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };
    const g2Bd = computed.vars['--lgc-g2-backdrop'];
    const g2Img = `${computed.vars['--lgc-g2-bg']}, linear-gradient(180deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.sidebarInstances.values()) {
      inst.lightCtrl.setOptions({
        enabled: sbDragEnabled,
        intensityScale: sbDragScale,
        baseLightAngle: this.config?.refraction?.highlightAngle ?? 135,
      });
      inst.sidebarLens?.setOptions({ enabled: sbLensOn, physics: lensPhysics });
      if (inst._appliedBd !== g2Bd) {
        inst._appliedBd = g2Bd;
        inst.panelEl.style.setProperty('backdrop-filter', g2Bd, 'important');
        inst.panelEl.style.setProperty('-webkit-backdrop-filter', g2Bd, 'important');
      }
      if (inst.panelEl.style.backgroundColor !== 'transparent') {
        inst.panelEl.style.setProperty('background-color', 'transparent', 'important');
      }
      if (inst._appliedBg !== g2Img) {
        inst._appliedBg = g2Img;
        inst.panelEl.style.setProperty('background-image', g2Img, 'important');
      }
    }
  }

  _scheduleDeferredSwitchSync(delayMs = 160) {
    if (this._switchSyncTimer) this.win.clearTimeout(this._switchSyncTimer);
    this._switchSyncTimer = this.win.setTimeout(() => {
      this._switchSyncTimer = 0;
      if (!this.config?.enabled) return;
      const settingsOpen = Boolean(this.settingsCtrl?.modalEl?.isConnected);
      if (settingsOpen) return;
      for (const inst of this.instances.values()) {
        if (inst.textAwareCtrl && inst.composerEl?.isConnected) {
          inst.textAwareCtrl.setEnabled(this.config.material?.smartTextTransparency !== false);
          const isTextUnder = Boolean(inst.textAwareCtrl.evaluate(true));
          this._applyComposerClearState(inst, isTextUnder);
        }
      }
      const sessions = this.sessionBridge.scanSessions();
      const activeId = sessions.find((s) => s.isSelected || s.isActive)?.id || null;
      if (
        sessions.length !== this._lastTelemetry.sessionCount ||
        activeId !== this._lastActiveSessionId ||
        this.instances.size !== this._lastTelemetry.composerCount
      ) {
        this._lastActiveSessionId = activeId;
        this._emitTelemetry({
          composerCount: this.instances.size,
          sidebarCount: this.sidebarInstances.size,
          sessionCount: sessions.length,
          sessions,
        });
      }
      if (typeof this.onLayoutChange === 'function') this.onLayoutChange();
    }, delayMs);
  }

  _attachSidebar(panelEl) {
    if (this.sidebarInstances.has(panelEl)) return this.sidebarInstances.get(panelEl);
    this._internalMutation = true;

    const splitEl = safeClosest(panelEl, '[data-testid="sidebar-split"]');
    const shellWraps = [];
    let cur = panelEl.parentElement;
    for (let i = 0; i < 5 && cur && cur !== splitEl && cur !== this.doc.body; i++) {
      cur.setAttribute(DOM_IDS.attrSidebarShell, '1');
      shellWraps.push(cur);
      cur = cur.parentElement;
    }

    panelEl.setAttribute(DOM_IDS.attrSidebarPanel, '1');
    const navEl = panelEl.querySelector(SB_NAV_SEL);
    const listEl = panelEl.querySelector(SB_LIST_SEL);
    if (navEl) navEl.setAttribute(DOM_IDS.attrSidebarNav, '1');
    if (listEl) listEl.setAttribute(DOM_IDS.attrSidebarList, '1');

    const layers = this._mountOpticalLayers(panelEl);
    this._internalMutation = false;

    const lightCtrl = new LiquidDragStretchController({
      hitTarget: panelEl,
      visualTargets: [panelEl],
      lightTargets: layers[0] ? [layers[0]] : [panelEl],
      rimTargets: layers[1] ? [layers[1]] : [panelEl],
      win: this.win,
      maxTravel: 16,
      maxStretch: 0.06,
      stretchGain: 0.00014,
      stiffness: 310,
      damping: 21,
      shouldIgnoreStart: (e) =>
        Boolean(
          e.target?.closest?.(
            '[data-agy-lgc-drag-item="1"], [data-testid="conversation-row-sidebar"], .agy-sidebar-row, [data-agy-lgc-sidebar-list="1"]',
          ),
        ) || (e.offsetX !== undefined && e.offsetX > panelEl.clientWidth - 14),
      onMotion: (level) => this._handleDragRefraction('sidebar', level),
    });

    const lensHostEl = listEl || panelEl;
    let sidebarLens = null;
    let rowAttrObs = null;
    if (lensHostEl) {
      this._internalMutation = true;
      sidebarLens = new NativeLiquidLensTrack({
        doc: this.doc,
        win: this.win,
        containerEl: lensHostEl,
        axis: 'vertical',
        useShadowDom: true,
        getItems: () =>
          safeQueryAll(lensHostEl, '[data-testid="conversation-row-sidebar"], .agy-sidebar-row').map((el, i) => ({
            id: el.getAttribute('data-cascade-id') || el.getAttribute('data-conv-id') || `sb-row-${i}`,
            el,
            isActive: el.getAttribute('data-selected') === 'true' || el.classList.contains('active'),
          })),
        shouldIgnoreStart: (e) =>
          Boolean(
            e.target?.closest?.(
              'button[data-testid="conversation-archive-button"], button[data-testid="conversation-kebab"], [data-testid="section-header"], [data-testid="sidebar-add-project-button"], [data-testid="customize-sidebar-button"]',
            ),
          ) || !e.target?.closest?.('[data-testid="conversation-row-sidebar"], .agy-sidebar-row'),
        onActivateItem: (winner) => {
          if (winner?.id) this.switchToSession(winner.id);
        },
        onMotion: (level, isDragging) => this._handleDragRefraction('sidebar-lens', level, isDragging),
      });
      this._internalMutation = false;

      if (typeof this.win.MutationObserver === 'function') {
        let syncRaf = 0;
        let pendingChildList = false;
        rowAttrObs = new this.win.MutationObserver((mutations) => {
          if (this._internalMutation) return;
          let shouldSync = false;
          let sawChildList = false;
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.type === 'childList') {
              shouldSync = true;
              sawChildList = true;
              break;
            }
            if (
              m.type === 'attributes' &&
              m.target?.matches?.('[data-testid="conversation-row-sidebar"], .agy-sidebar-row')
            ) {
              shouldSync = true;
            }
          }
          if (!shouldSync) return;
          if (sawChildList) pendingChildList = true;
          else this._switchQuietUntil = performance.now() + 340;
          if (syncRaf) return;
          syncRaf = this.win.requestAnimationFrame(() => {
            syncRaf = 0;
            const needMeasure = pendingChildList;
            pendingChildList = false;
            if (!this._internalMutation) sidebarLens?.syncSlots(false, false, !needMeasure);
          });
        });
        rowAttrObs.observe(lensHostEl, {
          attributes: true,
          attributeFilter: ['data-selected', 'class'],
          childList: true,
          subtree: true,
        });
      }
    }

    const inst = { panelEl, shellWraps, navEl, listEl, layers, lightCtrl, sidebarLens, rowAttrObs };
    this.sidebarInstances.set(panelEl, inst);
    return inst;
  }

  _handleDragRefraction(sourceKey, level, isDragging = true) {
    // Only boost SVG <feDisplacementMap> during active pointer drags; passive click-switch glides keep GPU filter static (0 recompilation!)
    if (!isDragging && level > 0.001) return;
    if (!this._dragMotionLevels) this._dragMotionLevels = new Map();
    if (level <= 0.001) this._dragMotionLevels.delete(sourceKey);
    else this._dragMotionLevels.set(sourceKey, level);

    let peak = 0;
    for (const v of this._dragMotionLevels.values()) {
      if (v > peak) peak = v;
    }

    const boostScale = (this.config?.sidebar?.dragRefractionBoost ?? 120) / 100;
    const effPeak = peak < 0.08 ? 0 : peak;
    const dynamicScale = this._baseRefractScale + effPeak * 26 * boostScale;
    const now = performance.now();
    const prevScale = this._lastDynamicRefractScale ?? this._baseRefractScale;
    if (effPeak > 0 && Math.abs(dynamicScale - prevScale) < 2 && now - (this._lastRefractPushTs || 0) < 55) {
      return;
    }
    if (dynamicScale === prevScale) return;
    this._lastDynamicRefractScale = dynamicScale;
    this._lastRefractPushTs = now;

    const bevel = this._lastBevelRatio || 0.16;
    if (this._baseRefractScale > 0 || effPeak > 0.01) {
      this.svgHost.ensureMounted(dynamicScale, bevel);
    } else {
      this.svgHost.setScale(0);
    }
  }

  _syncSidebarDragControllers() {
    const dragEnabled = this.config?.enabled && this.config?.sidebar?.enabled !== false && this.config?.sidebar?.dragStretchEnabled !== false;
    const intensityScale = (this.config?.sidebar?.dragStretchIntensity ?? 115) / 100;
    const baseAngle = this.config?.refraction?.highlightAngle ?? 135;

    if (!dragEnabled) {
      this._detachAllDragItems();
      return;
    }

    // Prune disconnected items
    for (const [el, ctrl] of this.dragControllers) {
      if (!el.isConnected) {
        ctrl.destroy();
        el.removeAttribute('data-agy-lgc-drag-item');
        this.dragControllers.delete(el);
      }
    }

    const useSidebarLens = this.config?.sessionSwitcher?.sidebarLensEnabled !== false;
    const rowSel = useSidebarLens
      ? '[data-testid="sidebar-navigation-items"] > a, [data-testid="sidebar-navigation-items"] > button, [data-testid="sidebar-navigation-items"] > div > a, [data-testid="sidebar-navigation-items"] > div > button'
      : '[data-testid="conversation-row-sidebar"], .agy-sidebar-row, [data-testid="sidebar-navigation-items"] > a, [data-testid="sidebar-navigation-items"] > button, [data-testid="sidebar-navigation-items"] > div > a, [data-testid="sidebar-navigation-items"] > div > button';

    const targets = [];
    for (const inst of this.sidebarInstances.values()) {
      const rows = safeQueryAll(inst.panelEl, rowSel);
      for (const r of rows) {
        if (!targets.includes(r)) targets.push(r);
      }
    }

    // Detach any item no longer in targets (e.g. conversation rows handed over to NativeLiquidLensTrack)
    for (const [el, ctrl] of Array.from(this.dragControllers.entries())) {
      if (!targets.includes(el)) {
        ctrl.destroy();
        el.removeAttribute('data-agy-lgc-drag-item');
        this.dragControllers.delete(el);
      }
    }

    for (const itemEl of targets) {
      let ctrl = this.dragControllers.get(itemEl);
      if (!ctrl) {
        this._internalMutation = true;
        itemEl.setAttribute('data-agy-lgc-drag-item', '1');
        this._internalMutation = false;
        ctrl = new LiquidDragStretchController({
          hitTarget: itemEl,
          visualTargets: [itemEl],
          win: this.win,
          maxTravel: 20,
          maxStretch: 0.18,
          stretchGain: 0.00024,
          stiffness: 340,
          damping: 22,
          onMotion: (level) => this._handleDragRefraction(itemEl, level),
        });
        this.dragControllers.set(itemEl, ctrl);
      }
      ctrl.setOptions({ enabled: true, intensityScale, baseLightAngle: baseAngle });
    }
  }

  _detachAllDragItems() {
    for (const [el, ctrl] of this.dragControllers) {
      ctrl.destroy();
      el.removeAttribute('data-agy-lgc-drag-item');
    }
    this.dragControllers.clear();
  }

  _detachSidebar(panelEl) {
    const inst = this.sidebarInstances.get(panelEl);
    if (!inst) return;
    inst.lightCtrl.destroy();
    inst.sidebarLens?.destroy();
    inst.rowAttrObs?.disconnect();
    this._internalMutation = true;
    panelEl.style.removeProperty('backdrop-filter');
    panelEl.style.removeProperty('-webkit-backdrop-filter');
    panelEl.style.removeProperty('background-color');
    panelEl.style.removeProperty('background-image');
    panelEl.style.removeProperty('border-radius');
    panelEl.removeAttribute(DOM_IDS.attrSidebarPanel);
    if (inst.navEl) inst.navEl.removeAttribute(DOM_IDS.attrSidebarNav);
    if (inst.listEl) inst.listEl.removeAttribute(DOM_IDS.attrSidebarList);
    for (const w of inst.shellWraps) w.removeAttribute(DOM_IDS.attrSidebarShell);
    for (const layer of inst.layers) {
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    }
    this._internalMutation = false;
    this.sidebarInstances.delete(panelEl);
  }

  _detachAllSidebars() {
    for (const [el] of Array.from(this.sidebarInstances.entries())) {
      this._detachSidebar(el);
    }
  }

  _ensureMenubarPill() {
    const tmb = this.doc?.querySelector?.('[data-testid="title-menu-bar"]');
    if (!tmb) return;
    const items = safeQueryAll(tmb, '[data-testid="title-menu-bar-item"]').filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (items.length === 0) return;

    this._internalMutation = true;
    // Tag enclosing top titlebar row (direct child of .agy-shell) so its z-index elevates above the glass sidebar
    let rowHost = tmb.parentElement;
    for (let i = 0; i < 4 && rowHost && rowHost !== this.doc.body; i++) {
      if (rowHost.parentElement?.classList?.contains('agy-shell') || rowHost.classList?.contains('shrink-0')) {
        if (rowHost.getAttribute('data-agy-lgc-titlebar-row') !== '1') {
          rowHost.setAttribute('data-agy-lgc-titlebar-row', '1');
        }
        this._titlebarRowEl = rowHost;
        break;
      }
      rowHost = rowHost.parentElement;
    }

    // Tag each menu item's direct slot wrapper inside title-menu-bar so CSS docks them vertically at right-center
    const slots = [];
    for (const item of items) {
      const slot = item.parentElement;
      if (slot && slot.parentElement === tmb) {
        if (slot.getAttribute('data-agy-lgc-menubar-slot') !== '1') {
          slot.setAttribute('data-agy-lgc-menubar-slot', '1');
        }
        slots.push(slot);
      }
    }
    this._menubarSlots = slots;

    let pill = tmb.querySelector(':scope > .agy-lgc-menubar-pill');
    if (!pill) {
      pill = this.doc.createElement('div');
      pill.className = 'agy-lgc-menubar-pill';
      pill.setAttribute('aria-hidden', 'true');
      const light = this.doc.createElement('div');
      light.className = 'agy-lgc-light-layer';
      const rim = this.doc.createElement('div');
      rim.className = 'agy-lgc-rim-layer';
      pill.append(light, rim);
      tmb.insertBefore(pill, tmb.firstChild);
    }
    this._internalMutation = false;
    this._menubarPill = pill;
    this._positionMenubarPill(tmb, items, pill);

    const sw = this.config?.sessionSwitcher || {};
    const menubarLensOn = this.config?.sidebar?.enabled !== false && sw.menubarLensEnabled !== false;

    if (!this._menubarLens) {
      this._internalMutation = true;
      this._menubarLens = new NativeLiquidLensTrack({
        doc: this.doc,
        win: this.win,
        containerEl: pill,
        hitContainerEl: tmb,
        outerSwayEl: pill,
        axis: 'vertical',
        hideWhenIdle: true,
        useShadowDom: true,
        getItems: () =>
          safeQueryAll(tmb, '[data-testid="title-menu-bar-item"]').map((el, i) => ({
            id: `menubar-item-${i}`,
            el,
            isActive: el.hasAttribute('data-popup-open'),
          })),
        shouldIgnoreStart: (e) => !e.target?.closest?.('[data-testid="title-menu-bar-item"], .agy-lgc-menubar-pill'),
        onActivateItem: (winner) => {
          try {
            winner?.el?.click?.();
          } catch {
            /* ignore */
          }
        },
        onMotion: (level, isDragging) => this._handleDragRefraction('menubar-lens', level, isDragging),
      });
      this._internalMutation = false;

      if (typeof this.win.MutationObserver === 'function') {
        this._menubarPopupObs = new this.win.MutationObserver(() => {
          if (this._internalMutation) return;
          this._internalMutation = true;
          for (const slot of this._menubarSlots || []) {
            const open = Boolean(slot.querySelector('[data-popup-open]'));
            if (open) slot.setAttribute('data-agy-lgc-slot-open', '1');
            else slot.removeAttribute('data-agy-lgc-slot-open');
          }
          this._internalMutation = false;
          this._menubarLens?.syncSlots(false);
        });
        this._menubarPopupObs.observe(tmb, {
          attributes: true,
          attributeFilter: ['data-popup-open'],
          subtree: true,
        });
      }
    }

    this._menubarLens.setOptions({
      enabled: menubarLensOn,
      physics: {
        stretchIntensity: sw.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
        inertiaIntensity: sw.inertiaIntensity ?? 105,
        magneticStrength: sw.magneticStrength ?? 115,
        reboundSpeed: sw.reboundSpeed ?? 115,
        refractionStrength: sw.refractionStrength ?? 58,
      },
    });
    this._menubarLens.syncSlots(false);

    if (!this._menubarObserver && typeof this.win.ResizeObserver === 'function') {
      this._menubarObserver = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._menubarObserver.observe(tmb);
    }

    if (!this._menubarResizeHandler) {
      this._menubarResizeHandler = () => this._scheduleLayoutSync();
      this.win.addEventListener('resize', this._menubarResizeHandler, { passive: true });
    }

    this._ensureTopNavigationBar();
  }

  _scheduleLayoutSync() {
    if (this._layoutSyncRaf) return;
    this._layoutSyncRaf = this.win.requestAnimationFrame(() => {
      this._layoutSyncRaf = 0;
      if (!this.config?.enabled) return;
      const curTmb = this.doc?.querySelector?.('[data-testid="title-menu-bar"]');
      if (curTmb && this._menubarPill?.isConnected) {
        const curItems = safeQueryAll(curTmb, '[data-testid="title-menu-bar-item"]');
        this._positionMenubarPill(curTmb, curItems, this._menubarPill);
        this._menubarLens?.syncSlots(false);
      }
      this._ensureSidebarTopbarAlignment();
      this._ensureOutlineTriggerPosition();
      if (typeof this.onLayoutChange === 'function') this.onLayoutChange();
    });
  }

  _ensureTopNavigationBar() {
    const toolbar = this.doc?.querySelector?.('[data-testid="pane-titlebar-toolbar"]');
    if (!toolbar) return;
    const header = toolbar.parentElement;
    const auxBtn = this.doc?.querySelector?.('[data-testid="toggle-aux-sidebar"]');
    const auxWrap = auxBtn?.parentElement;
    this._internalMutation = true;
    if (toolbar.getAttribute('data-agy-lgc-nav-toolbar') !== '1') {
      toolbar.setAttribute('data-agy-lgc-nav-toolbar', '1');
    }
    this._navToolbarEl = toolbar;
    if (header) {
      if (header.getAttribute('data-agy-lgc-nav-header') !== '1') {
        header.setAttribute('data-agy-lgc-nav-header', '1');
      }
      this._navHeaderEl = header;
      const centerNav = Array.from(header.children).find((c) => c !== toolbar);
      if (centerNav && centerNav.getAttribute('data-agy-lgc-nav-center') !== '1') {
        centerNav.setAttribute('data-agy-lgc-nav-center', '1');
        this._navCenterEl = centerNav;
      }
    }
    if (auxWrap && auxWrap.getAttribute('data-agy-lgc-aux-wrap') !== '1') {
      auxWrap.setAttribute('data-agy-lgc-aux-wrap', '1');
      this._auxWrapEl = auxWrap;
    }
    this._internalMutation = false;
  }

  _detachTopNavigationBar() {
    this._internalMutation = true;
    if (this._navToolbarEl) {
      this._navToolbarEl.removeAttribute('data-agy-lgc-nav-toolbar');
      this._navToolbarEl = null;
    }
    if (this._navHeaderEl) {
      this._navHeaderEl.removeAttribute('data-agy-lgc-nav-header');
      this._navHeaderEl = null;
    }
    if (this._navCenterEl) {
      this._navCenterEl.removeAttribute('data-agy-lgc-nav-center');
      this._navCenterEl = null;
    }
    this._internalMutation = false;
  }

  _positionMenubarPill(tmb, items, pill) {
    if (!items || items.length === 0 || !pill) return;

    const pillRight = 10;
    const pillWidth = 36;
    const slotRight = pillRight + Math.round((pillWidth - 28) / 2); // 14px -> dead-centered inside 36px pill
    const padY = 8;
    const gapY = 4;

    const heights = items.map((it) => {
      const r = it.getBoundingClientRect();
      return Math.max(36, Math.round(r.height || 40));
    });
    const contentH = heights.reduce((a, b) => a + b, 0) + gapY * Math.max(0, items.length - 1);
    const pillH = contentH + padY * 2;
    const winH = this.win?.innerHeight || 900;
    const pillTop = Math.max(82, Math.round((winH - pillH) / 2));

    const geomKey = `${pillRight}:${pillTop}:${pillWidth}:${pillH}:${heights.join(',')}`;
    if (this._menubarPillGeomKey === geomKey && this._menubarPillGeomEl === pill) return;
    this._menubarPillGeomKey = geomKey;
    this._menubarPillGeomEl = pill;

    this._internalMutation = true;
    pill.style.left = 'auto';
    pill.style.right = `${pillRight}px`;
    pill.style.top = `${pillTop}px`;
    pill.style.width = `${pillWidth}px`;
    pill.style.height = `${pillH}px`;

    let curY = pillTop + padY;
    for (let i = 0; i < items.length; i++) {
      const slot = items[i].parentElement;
      if (slot && slot.parentElement === tmb) {
        slot.style.left = 'auto';
        slot.style.right = `${slotRight}px`;
        slot.style.top = `${curY}px`;
        slot.style.height = `${heights[i]}px`;
      }
      curY += heights[i] + gapY;
    }
    this._internalMutation = false;
  }

  _ensureSidebarTopbarAlignment() {
    const appBtn = this.doc?.querySelector?.('[data-testid="app-icon-new-conversation-button"]');
    const cluster = appBtn?.closest?.('.absolute');
    if (!cluster) return;

    const sb = this.doc?.querySelector?.(`[${DOM_IDS.attrSidebarPanel}="1"]`);
    const sbRect = sb?.getBoundingClientRect?.();
    const isSidebarOpen = Boolean(
      this.config?.enabled &&
      this.config?.sidebar?.enabled !== false &&
      sb &&
      sbRect &&
      sbRect.width > 120 &&
      sbRect.height > 120,
    );

    if (!isSidebarOpen) {
      this._detachSidebarTopbarAlignment();
      return;
    }

    const navEl = sb.querySelector(`[${DOM_IDS.attrSidebarNav}="1"]`);
    const navRect = navEl?.getBoundingClientRect?.();
    const firstNavIcon = navEl?.querySelector?.('button svg, a svg');
    const firstNavIconRect = firstNavIcon?.getBoundingClientRect?.();
    const containingEl = cluster.offsetParent || cluster.parentElement;
    const parentRect = containingEl?.getBoundingClientRect?.() || { left: 0, top: 30 };

    // Align ✦ icon center with `新建会话` icon center on the left, and 🔍 right edge with `Ctrl+N` on the right!
    const desiredLeftAbs =
      firstNavIconRect && firstNavIconRect.width > 0
        ? Math.round(firstNavIconRect.left + firstNavIconRect.width / 2 - 16)
        : navRect && navRect.width > 100
          ? Math.round(navRect.left + 4)
          : Math.round(sbRect.left + 13);
    const desiredRightAbs =
      navRect && navRect.width > 100
        ? Math.round(navRect.right - 2)
        : Math.round(sbRect.right - 11);
    const targetWidth = Math.max(140, desiredRightAbs - desiredLeftAbs);

    // Vertically center the 28px icon strip neatly inside the gap between sidebar top border and first nav row
    const headerZoneTop = sbRect.top;
    const headerZoneBottom = navRect && navRect.top > sbRect.top + 32 ? navRect.top : sbRect.top + 41;
    const centerY = (headerZoneTop + headerZoneBottom) / 2;
    const targetTopRel = Math.max(8, Math.round(centerY - 14 - parentRect.top));
    const targetLeftRel = Math.max(12, Math.round(desiredLeftAbs - parentRect.left));

    const topbarKey = `${targetLeftRel}:${targetTopRel}:${Math.round(targetWidth)}`;
    if (topbarKey !== this._appliedTopbarKey || this._sbTopbarEl !== cluster) {
      this._appliedTopbarKey = topbarKey;
      this._internalMutation = true;
      cluster.setAttribute('data-agy-lgc-sb-topbar', '1');
      cluster.style.setProperty('--lgc-sb-topbar-left', `${targetLeftRel}px`);
      cluster.style.setProperty('--lgc-sb-topbar-top', `${targetTopRel}px`);
      cluster.style.setProperty('--lgc-sb-topbar-width', `${Math.round(targetWidth)}px`);
      this._sbTopbarEl = cluster;
      this._internalMutation = false;
    }

    if (!this._sbTopbarResizeObs && typeof this.win.ResizeObserver === 'function') {
      this._sbTopbarResizeObs = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._sbTopbarResizeObs.observe(sb);
    }
  }

  _ensureOutlineTriggerPosition() {
    const html = this.doc?.documentElement;
    if (!html || !this.config?.enabled) return;

    const btn = this.doc?.querySelector?.('button.ag-cs-nav-outline-trigger');
    const convNav = this.doc?.querySelector?.('[data-testid="conversation-navigator"]');
    const convView = this.doc?.querySelector?.('[data-testid="conversation-view"]');
    const sb = this.doc?.querySelector?.(`[${DOM_IDS.attrSidebarPanel}="1"]`);
    const tabsEl = this.doc?.getElementById?.('ag-om-session-tabs');

    const sbRect = sb?.getBoundingClientRect?.();
    const convRect = convView?.getBoundingClientRect?.();
    const tabsRect = tabsEl?.getBoundingClientRect?.();

    const sbOpen = Boolean(sb && sbRect && sbRect.width > 120 && sbRect.height > 120);
    const hasTabs = Boolean(tabsEl && tabsRect && tabsRect.height > 12 && tabsRect.bottom > 70 && tabsRect.bottom < 160);

    // Anchor cleanly 12px inside the conversation viewport left edge & strictly right of open sidebar
    let leftPx = sbOpen ? Math.round(sbRect.right + 14) : 14;
    if (convRect && convRect.width > 100) {
      leftPx = Math.max(leftPx, Math.round(convRect.left + 12));
    }

    // Sit cleanly below optional conversation tabs (`对话 / 文件`), or 12px below header if no tabs
    let topPx = hasTabs
      ? Math.round(tabsRect.bottom + 10)
      : convRect && convRect.top >= 60
        ? Math.round(convRect.top + 12)
        : 84;
    topPx = Math.max(80, topPx);

    const outlineKey = `${leftPx}:${topPx}`;
    const convNavWrap = convNav?.parentElement;
    const needsNavWrapTag = Boolean(convNavWrap && convNavWrap.getAttribute('data-agy-lgc-conv-nav-wrap') !== '1');
    if (outlineKey !== this._appliedOutlineKey || this._outlineBtnEl !== btn || needsNavWrapTag) {
      this._appliedOutlineKey = outlineKey;
      this._internalMutation = true;
      if (needsNavWrapTag) {
        convNavWrap.setAttribute('data-agy-lgc-conv-nav-wrap', '1');
        this._convNavWrapEl = convNavWrap;
      }
      if (btn) {
        // Inline !important beats third-party ID-selector `top: 44px !important` overrides deterministically (ZERO <html> writes!)
        btn.style.setProperty('position', 'fixed', 'important');
        btn.style.setProperty('left', `${leftPx}px`, 'important');
        btn.style.setProperty('top', `${topPx}px`, 'important');
        btn.style.setProperty('right', 'auto', 'important');
        btn.style.setProperty('bottom', 'auto', 'important');
        btn.style.setProperty('z-index', '62', 'important');
        btn.style.setProperty('visibility', 'visible', 'important');
        this._outlineBtnEl = btn;
      }
      this._internalMutation = false;
    }

    if (convView && this._outlineConvObserved !== convView && typeof this.win.ResizeObserver === 'function') {
      if (this._outlineResizeObs) this._outlineResizeObs.disconnect();
      this._outlineResizeObs = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._outlineResizeObs.observe(convView);
      this._outlineConvObserved = convView;
    }
  }

  _detachOutlineTriggerPosition() {
    if (this._outlineResizeObs) {
      this._outlineResizeObs.disconnect();
      this._outlineResizeObs = null;
      this._outlineConvObserved = null;
    }
    const html = this.doc?.documentElement;
    const btn = this._outlineBtnEl || this.doc?.querySelector?.('button.ag-cs-nav-outline-trigger');
    this._internalMutation = true;
    html?.style?.removeProperty('--lgc-outline-left');
    html?.style?.removeProperty('--lgc-outline-top');
    if (btn) {
      btn.style.removeProperty('position');
      btn.style.removeProperty('left');
      btn.style.removeProperty('top');
      btn.style.removeProperty('right');
      btn.style.removeProperty('bottom');
      btn.style.removeProperty('z-index');
      btn.style.removeProperty('visibility');
    }
    this._outlineBtnEl = null;
    this._internalMutation = false;
  }

  _detachSidebarTopbarAlignment() {
    this._detachOutlineTriggerPosition();
    if (this._sbTopbarResizeObs) {
      this._sbTopbarResizeObs.disconnect();
      this._sbTopbarResizeObs = null;
    }
    const cluster = this._sbTopbarEl || this.doc?.querySelector?.('[data-agy-lgc-sb-topbar="1"]');
    if (!cluster) return;
    this._internalMutation = true;
    cluster.removeAttribute('data-agy-lgc-sb-topbar');
    cluster.style.removeProperty('--lgc-sb-topbar-left');
    cluster.style.removeProperty('--lgc-sb-topbar-top');
    cluster.style.removeProperty('--lgc-sb-topbar-width');
    this._sbTopbarEl = null;
    this._internalMutation = false;
  }

  _detachMenubarPill() {
    this._menubarLens?.destroy();
    this._menubarLens = null;
    if (this._menubarPopupObs) {
      this._menubarPopupObs.disconnect();
      this._menubarPopupObs = null;
    }
    if (this._menubarObserver) {
      this._menubarObserver.disconnect();
      this._menubarObserver = null;
    }
    if (this._menubarResizeHandler) {
      this.win.removeEventListener('resize', this._menubarResizeHandler);
      this._menubarResizeHandler = null;
    }
    const pill = this._menubarPill || this.doc?.querySelector?.('[data-testid="title-menu-bar"] > .agy-lgc-menubar-pill');
    if (pill && pill.parentNode) {
      this._internalMutation = true;
      pill.parentNode.removeChild(pill);
      this._internalMutation = false;
    }
    if (Array.isArray(this._menubarSlots)) {
      this._internalMutation = true;
      for (const slot of this._menubarSlots) {
        slot.removeAttribute('data-agy-lgc-menubar-slot');
        slot.style.removeProperty('left');
        slot.style.removeProperty('right');
        slot.style.removeProperty('top');
        slot.style.removeProperty('height');
      }
      this._menubarSlots = [];
      this._internalMutation = false;
    }
    if (this._titlebarRowEl) {
      this._titlebarRowEl.removeAttribute('data-agy-lgc-titlebar-row');
      this._titlebarRowEl = null;
    }
    this._detachSidebarTopbarAlignment();
    this._detachTopNavigationBar();
    this._menubarPill = null;
  }

  _syncTriSwitchStyle(theme = 'dark') {
    const tri = this.doc?.getElementById?.('ag-theme-tri-switch-host');
    const sr = tri?.shadowRoot;
    if (!sr) return;
    const isLight = theme === 'light';
    let st = sr.getElementById('agy-lgc-tri-style');
    if (!st) {
      st = this.doc.createElement('style');
      st.id = 'agy-lgc-tri-style';
      sr.appendChild(st);
    }
    // Scale proportionally to fill the vacated top-left slot directly above the 244px glass sidebar
    // while keeping .track's native 372px internal width so JS 0/125/250 thumb stops remain pixel-exact!
    const nextCss = `
      :host {
        width: 238px !important;
        height: 27px !important;
        margin-left: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .wrap {
        zoom: 0.64 !important;
      }
      .bloom, .halo, .reflect { display: none !important; }
      .track {
        width: 372px !important;
        height: 42px !important;
        border-radius: 999px !important;
        background: ${isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)'} !important;
        border: 1.6px solid ${isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.18)'} !important;
        box-shadow: inset 0 2px 6px rgba(0, 0, 0, ${isLight ? '0.08' : '0.32'}), inset 0 -1px 1px rgba(255, 255, 255, 0.14) !important;
      }
      .stop-hints {
        padding: 0 10px !important;
      }
      .stop-hint svg {
        width: 22px !important;
        height: 22px !important;
        stroke-width: 2.2 !important;
      }
      .anchor {
        top: 4px !important;
        left: 10px !important;
        width: 102px !important;
        height: 34px !important;
      }
      .body {
        border-radius: 999px !important;
        background: ${
          isLight
            ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(238, 240, 245, 0.88) 100%)'
            : 'linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.08) 100%)'
        } !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, ${isLight ? '0.14' : '0.42'}), inset 0 1.4px 1px rgba(255, 255, 255, ${isLight ? '0.96' : '0.52'}) !important;
      }
      .crisp {
        inset: -1px !important;
        border-radius: 999px !important;
        padding: 1.6px !important;
      }
      .crisp::before {
        background: conic-gradient(from 132deg, rgba(255,255,255,0.10) 0deg, rgba(255,255,255,0.10) 200deg, rgba(255,255,255,0.78) 315deg, rgba(255,255,255,0.22) 360deg) !important;
      }
      canvas {
        width: 25px !important;
        height: 25px !important;
      }
    `;
    if (st.textContent !== nextCss) st.textContent = nextCss;
  }

  _detachTriSwitchStyle() {
    const tri = this.doc?.getElementById?.('ag-theme-tri-switch-host');
    const st = tri?.shadowRoot?.getElementById?.('agy-lgc-tri-style');
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  _detachAllComposers() {
    for (const [el] of Array.from(this.instances.entries())) {
      this._detachComposer(el);
    }
    for (const [scrollEl, fn] of Array.from(this._scrollBindings.entries())) {
      scrollEl.removeEventListener('scroll', fn);
      this._scrollBindings.delete(scrollEl);
    }
  }

  applyConfig(config) {
    this.config = config;
    const html = this.doc?.documentElement;

    if (!config.enabled) {
      this._appliedRootVars.clear();
      this._appliedRootAttrs.clear();
      this._appliedTopbarKey = '';
      this._appliedOutlineKey = '';
      if (html) {
        html.removeAttribute(DOM_IDS.attrActive);
        html.removeAttribute('data-agy-lgc-svg-refract');
        html.removeAttribute('data-agy-lgc-flow');
        html.removeAttribute(DOM_IDS.attrTheme);
        html.removeAttribute(DOM_IDS.attrPerf);
        html.removeAttribute(DOM_IDS.attrSidebarFloating);
        html.removeAttribute(DOM_IDS.attrSidebarRows);
        html.removeAttribute(DOM_IDS.attrSidebarLens);
        html.removeAttribute(DOM_IDS.attrMenubarLens);
        html.removeAttribute(DOM_IDS.attrGlobalAmbient);
        html.removeAttribute(DOM_IDS.attrGlobalConv);
        html.removeAttribute(DOM_IDS.attrGlobalModals);
        html.removeAttribute(DOM_IDS.attrGlobalPanes);
        html.removeAttribute(DOM_IDS.attrGlobalPages);
      }
      this._detachAllComposers();
      this._detachAllSidebars();
      this._detachAllDragItems();
      this._detachMenubarPill();
      this._detachTriSwitchStyle();
      this._syncReducedMotionStyle(false);
      this.settingsCtrl?.detach();
      this.svgHost.destroy();
      this._emitTelemetry({ composerCount: 0, sidebarCount: 0 });
      return;
    }

    if (html) {
      const gs = config.globalSurfaces || {};
      const gOn = config.glassEnabled !== false;
      this._setRootAttr(html, DOM_IDS.attrSidebarFloating, config.sidebar?.floatingInset !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrSidebarRows, config.sidebar?.rowGlassHighlight !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalAmbient, gOn && gs.ambientBackdrop !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalConv, gOn && gs.conversationStream !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalModals, gOn && gs.modalsAndPopovers !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalPanes, gOn && gs.workbenchPanes !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalPages, gOn && gs.secondaryPages !== false ? '1' : '0');
    }

    this._ensureStyleSheet();
    if (html) this._setRootAttr(html, DOM_IDS.attrActive, '1');
    this.scanAndAttach();

    for (const inst of this.instances.values()) {
      inst.sizingCtrl.updateConfig(config);
    }
    this.refreshEnvironmentAndTokens();
  }

  _setRootAttr(html, key, val) {
    if (this._appliedRootAttrs.get(key) === val) return;
    this._appliedRootAttrs.set(key, val);
    html.setAttribute(key, val);
  }

  _setRootVar(html, key, val) {
    if (this._appliedRootVars.get(key) === val) return;
    this._appliedRootVars.set(key, val);
    html.style.setProperty(key, val);
  }

  _collectLiveGlassRoots() {
    const roots = [];
    const seen = new Set();
    const push = (el) => {
      if (el && el.isConnected && !seen.has(el)) {
        seen.add(el);
        roots.push(el);
      }
    };
    for (const inst of this.instances.values()) push(inst.composerEl);
    for (const inst of this.sidebarInstances.values()) push(inst.panelEl);
    push(this._menubarPill);
    push(this.doc?.querySelector?.('[data-agy-lgc-titlebar-row="1"]'));
    push(this.settingsCtrl?.modalEl);
    push(this.settingsCtrl?.backdropEl);
    push(this.doc?.getElementById?.(DOM_IDS.controlCenterHost));
    push(this.doc?.getElementById?.(DOM_IDS.sessionBottomHost));
    push(this.doc?.getElementById?.(DOM_IDS.sessionLeftHost));
    push(this.doc?.querySelector?.('[data-agy-lgc-outline-trigger="1"]'));
    push(this.doc?.querySelector?.('[data-agy-lgc-outline-panel="1"]'));
    for (const pop of safeQueryAll(this.doc, '[role="menu"], [role="listbox"], .om-st-more-menu')) {
      push(pop);
    }
    return roots;
  }

  _flushLiveScrubToRoot() {
    if (this._rootVarFlushTimer) {
      this.win.clearTimeout(this._rootVarFlushTimer);
      this._rootVarFlushTimer = 0;
    }
    const html = this.doc?.documentElement;
    if (html && this._liveScrubPendingVars.size > 0) {
      for (const [k, v] of this._liveScrubPendingVars.entries()) {
        this._setRootVar(html, k, v);
      }
      this._liveScrubPendingVars.clear();
    }
    if (this._liveScrubScopedMap.size > 0) {
      for (const [el, keys] of this._liveScrubScopedMap.entries()) {
        if (!el || !el.isConnected) continue;
        for (const k of keys) el.style.removeProperty(k);
      }
      this._liveScrubScopedMap.clear();
    }
  }

  /**
   * Fast optical-only config path (for live sliders, presets, refraction & animation tweaks):
   * - Skips full DOM rescan (`scanAndAttach`), GPU environment readback, and session scraping
   * - During active slider drag (`liveScrub: true`), scopes changed CSS vars directly to active glass roots
   *   (3x faster than full-document `<html>` recalc!) and commits once to `<html>` on release/settle
   */
  applyOpticalConfigFast(config, { liveScrub = false } = {}) {
    this.config = config;
    if (!config?.enabled) {
      this._flushLiveScrubToRoot();
      this.applyConfig(config);
      return;
    }
    this.refreshEnvironmentAndTokens({
      skipEnvSample: true,
      skipSessionScan: true,
      skipTextUnder: true,
      liveScrub,
    });
  }

  refreshEnvironmentAndTokens({ skipEnvSample = false, skipSessionScan = false, skipTextUnder = false, skipSidebarSync = false, liveScrub = false } = {}) {
    if (!this.config?.enabled) return;
    this._lastSampleTs = Date.now();
    const html = this.doc?.documentElement;
    if (!html) return;

    const firstInst = this.instances.values().next().value || null;
    const settingsCovering = Boolean(this.settingsCtrl?.modalEl?.isConnected);
    let primaryEnv;
    if ((skipEnvSample || settingsCovering) && this._lastComputed?.env) {
      primaryEnv = {
        ...this._lastComputed.env,
        detectedTheme: this.envSampler.detectHostTheme(firstInst?.composerEl),
      };
    } else {
      primaryEnv =
        this.config.refraction?.environmentAware && firstInst
          ? this.envSampler.sampleBehind(firstInst.composerEl)
          : {
              detectedTheme: this.envSampler.detectHostTheme(firstInst?.composerEl),
              source: 'theme',
            };
    }

    const computed = computeGlassTokens(this.config, primaryEnv, this.capabilities);

    this._lastComputed = computed;
    this._setRootAttr(html, DOM_IDS.attrTheme, computed.theme);
    this._setRootAttr(html, DOM_IDS.attrPerf, computed.perf.tier);
    this._setRootAttr(html, 'data-agy-lgc-flow', computed.perf.enableEdgeFlow ? '1' : '0');
    this._setRootAttr(html, 'data-agy-lgc-reduced-motion', computed.perf.reduceMotion ? '1' : '0');
    this._syncReducedMotionStyle(Boolean(computed.perf.reduceMotion));

    this._baseRefractScale = computed.perf.enableSvgRefraction ? computed.refractScale : 0;
    this._lastBevelRatio = computed.bevelRatio;
    if (computed.perf.enableSvgRefraction && computed.refractScale > 0) {
      const mounted = this.svgHost.ensureMounted(computed.refractScale, computed.bevelRatio);
      this._setRootAttr(html, 'data-agy-lgc-svg-refract', mounted ? '1' : '0');
    } else {
      this._setRootAttr(html, 'data-agy-lgc-svg-refract', '0');
      this.svgHost.setScale(0);
    }

    // Diffed CSS variable updates:
    // - During active slider scrub (`liveScrub: true`), write changed vars ONLY to active visible glass roots (~3x faster than <html> full-tree recalc)
    //   and flush once to `<html>` when drag ends (`liveScrub: false` or 220ms idle).
    if (liveScrub) {
      const changedEntries = [];
      for (const [k, v] of Object.entries(computed.vars)) {
        const cur = this._liveScrubPendingVars.has(k)
          ? this._liveScrubPendingVars.get(k)
          : this._appliedRootVars.get(k);
        if (cur !== v) {
          this._liveScrubPendingVars.set(k, v);
          changedEntries.push([k, v]);
        }
      }
      if (changedEntries.length > 0) {
        const targets = this._collectLiveGlassRoots();
        for (const el of targets) {
          let keySet = this._liveScrubScopedMap.get(el);
          if (!keySet) {
            keySet = new Set();
            this._liveScrubScopedMap.set(el, keySet);
          }
          for (let i = 0; i < changedEntries.length; i++) {
            const [k, v] = changedEntries[i];
            el.style.setProperty(k, v);
            keySet.add(k);
          }
        }
      }
      if (this._rootVarFlushTimer) this.win.clearTimeout(this._rootVarFlushTimer);
      this._rootVarFlushTimer = this.win.setTimeout(() => this._flushLiveScrubToRoot(), 220);
    } else {
      if (this._liveScrubScopedMap.size > 0 || this._liveScrubPendingVars.size > 0) {
        this._flushLiveScrubToRoot();
      }
      for (const [k, v] of Object.entries(computed.vars)) {
        this._setRootVar(html, k, v);
      }
    }

    for (const inst of this.instances.values()) {
      inst.lightCtrl.setEnabled(computed.perf.enableMouseLight);
      const normalBackdrop = computed.vars['--lgc-g1-backdrop'];
      const normalBg = `${computed.vars['--lgc-g1-bg']}, linear-gradient(90deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
      inst._normalBackdrop = normalBackdrop;
      inst._normalBg = normalBg;
      if (inst.composerEl.style.backgroundColor !== 'transparent') {
        inst.composerEl.style.setProperty('background-color', 'transparent', 'important');
      }

      if (!skipTextUnder && !settingsCovering) {
        const nextScrollEl =
          this._findConversationScroller(inst.columnEl, inst.composerEl, inst.hierarchy?.dockEl) ||
          this._findConversationScroller(this.doc, inst.composerEl, inst.hierarchy?.dockEl);
        inst.textAwareCtrl?.setScrollEl(nextScrollEl);
        inst.textAwareCtrl?.setEnabled(this.config.material?.smartTextTransparency !== false);
        const isTextUnder = Boolean(inst.textAwareCtrl?.evaluate(true));
        this._applyComposerClearState(inst, isTextUnder);
      } else {
        this._applyComposerClearState(inst, Boolean(inst.textAwareCtrl?.active));
      }

      const isMulti = inst.composerEl.getAttribute(DOM_IDS.attrMultiline) === '1';
      const nextRadius = isMulti ? computed.vars['--lgc-radius-expanded'] : computed.vars['--lgc-radius'];
      if (inst._appliedRadius !== nextRadius) {
        inst._appliedRadius = nextRadius;
        inst.composerEl.style.setProperty('border-radius', nextRadius, 'important');
      }
    }

    const sbDragEnabled =
      this.config.sidebar?.enabled !== false &&
      this.config.sidebar?.dragStretchEnabled !== false &&
      !computed.perf.reduceMotion;
    const sbDragScale = (this.config.sidebar?.dragStretchIntensity ?? 115) / 100;

    const swCfg = this.config.sessionSwitcher || {};
    const sbLensOn = this.config.sidebar?.enabled !== false && swCfg.sidebarLensEnabled !== false && !computed.perf.reduceMotion;
    const mbLensOn = this.config.sidebar?.enabled !== false && swCfg.menubarLensEnabled !== false && !computed.perf.reduceMotion;
    this._setRootAttr(html, DOM_IDS.attrSidebarLens, sbLensOn ? '1' : '0');
    this._setRootAttr(html, DOM_IDS.attrMenubarLens, mbLensOn ? '1' : '0');

    const lensPhysics = {
      stretchIntensity: swCfg.stretchIntensity ?? this.config.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };

    const g2Bd = computed.vars['--lgc-g2-backdrop'];
    const g2Img = `${computed.vars['--lgc-g2-bg']}, linear-gradient(180deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.sidebarInstances.values()) {
      inst.lightCtrl.setOptions({
        enabled: sbDragEnabled,
        intensityScale: sbDragScale,
        baseLightAngle: this.config.refraction?.highlightAngle ?? 135,
      });
      inst.sidebarLens?.setOptions({ enabled: sbLensOn, physics: lensPhysics });
      if (!skipEnvSample && !skipSidebarSync) inst.sidebarLens?.syncSlots(false);
      if (inst._appliedBd !== g2Bd) {
        inst._appliedBd = g2Bd;
        inst.panelEl.style.setProperty('backdrop-filter', g2Bd, 'important');
        inst.panelEl.style.setProperty('-webkit-backdrop-filter', g2Bd, 'important');
      }
      if (inst.panelEl.style.backgroundColor !== 'transparent') {
        inst.panelEl.style.setProperty('background-color', 'transparent', 'important');
      }
      if (inst._appliedBg !== g2Img) {
        inst._appliedBg = g2Img;
        inst.panelEl.style.setProperty('background-image', g2Img, 'important');
      }
    }

    if (this.config.sidebar?.enabled !== false) {
      if (!skipEnvSample && !skipSidebarSync) {
        this._syncTriSwitchStyle(computed.theme);
        this._syncSidebarDragControllers();
        this._ensureTopNavigationBar();
      }
      this._menubarLens?.setOptions({ enabled: mbLensOn, physics: lensPhysics });
      if (!skipEnvSample && !skipSidebarSync) this._menubarLens?.syncSlots(false);
      if (this._menubarPill) {
        const g1Bd = computed.vars['--lgc-g1-backdrop'];
        if (this._menubarPillAppliedBd !== g1Bd) {
          this._menubarPillAppliedBd = g1Bd;
          this._menubarPill.style.setProperty('backdrop-filter', g1Bd, 'important');
          this._menubarPill.style.setProperty('-webkit-backdrop-filter', g1Bd, 'important');
        }
      }
    } else {
      this._detachMenubarPill();
      this._detachAllDragItems();
      this._detachTriSwitchStyle();
    }

    if (!skipEnvSample || settingsCovering) {
      this._syncSettingsModal(computed, lensPhysics);
    }

    if (skipSessionScan) {
      this._lastTelemetry = {
        ...this._lastTelemetry,
        theme: computed.theme,
        perfTier: computed.perf.tier,
        svgRefraction: computed.perf.enableSvgRefraction && computed.refractScale > 0,
        refractScale: computed.refractScale,
        updatedAt: Date.now(),
      };
      return;
    }

    const sessions = this.sessionBridge.scanSessions();
    this._emitTelemetry({
      composerCount: this.instances.size,
      sidebarCount: this.sidebarInstances.size,
      sessionCount: sessions.length,
      sessions,
      theme: computed.theme,
      perfTier: computed.perf.tier,
      svgRefraction: computed.perf.enableSvgRefraction && computed.refractScale > 0,
      refractScale: computed.refractScale,
      envAvgRgb: computed.env.avgRgb,
      envLeftRgb: computed.env.leftRgb,
      envCenterRgb: computed.env.centerRgb,
      envRightRgb: computed.env.rightRgb,
      envLuma: Number(computed.env.luma.toFixed(3)),
      envSource: computed.env.source,
      capabilities: this.capabilities,
    });
  }

  _emitTelemetry(patch) {
    this._lastTelemetry = { ...this._lastTelemetry, ...patch, updatedAt: Date.now() };
    if (typeof this.onTelemetry === 'function') {
      try {
        this.onTelemetry(this._lastTelemetry);
      } catch {
        /* ignore */
      }
    }
  }

  _syncSettingsModal(computed = this._lastComputed, physics = null) {
    if (!this.settingsCtrl) return;
    const swCfg = this.config?.sessionSwitcher || {};
    const effectivePhysics = physics || {
      stretchIntensity: swCfg.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };
    this.settingsCtrl.sync(this.config, {
      mouseLight: computed?.perf?.enableMouseLight !== false,
      physics: effectivePhysics,
    });
  }

  getSettingsState() {
    return this.settingsCtrl
      ? this.settingsCtrl.getState()
      : { open: false, activeTab: null, hasLens: false, segmentedCount: 0, reducedMotion: false };
  }

  isReducedMotion() {
    if (this._lastComputed?.perf) {
      return Boolean(this._lastComputed.perf.reduceMotion);
    }
    if (this.config?.reducedMotion === 'on') return true;
    if (this.config?.reducedMotion === 'off') return false;
    return Boolean(this.capabilities?.prefersReducedMotion);
  }

  getTelemetry() {
    return { ...this._lastTelemetry };
  }

  getSessionsSnapshot() {
    return this.sessionBridge.scanSessions();
  }

  _syncReducedMotionStyle(reduced) {
    if (!this.doc) return;
    const id = 'agy-lgc-reduced-motion-style';
    const existing = this.doc.getElementById(id);
    if (!reduced) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    const st = this.doc.createElement('style');
    st.id = id;
    st.setAttribute('data-agy-lgc-own', '1');
    st.textContent =
      'html[data-agy-lgc-reduced-motion="1"] *,html[data-agy-lgc-reduced-motion="1"] *::before,html[data-agy-lgc-reduced-motion="1"] *::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;animation-delay:0ms!important;transition-duration:0.01ms!important;}';
    (this.doc.head || this.doc.documentElement)?.appendChild(st);
  }

  switchToSession(id) {
    const res = this.sessionBridge.switchToSession(id);
    if (res.ok) {
      this._scheduleDeferredSwitchSync(220);
    }
    return res;
  }

  destroy() {
    if (this._bodyObserver) {
      this._bodyObserver.disconnect();
      this._bodyObserver = null;
    }
    if (this._themeObserver) {
      this._themeObserver.disconnect();
      this._themeObserver = null;
    }
    if (this._rescanTimer) {
      this.win.clearTimeout(this._rescanTimer);
      this._rescanTimer = 0;
    }
    if (this._sampleTimer) {
      this.win.clearTimeout(this._sampleTimer);
      this._sampleTimer = 0;
    }
    if (this._scrollSampleTimer) {
      this.win.clearTimeout(this._scrollSampleTimer);
      this._scrollSampleTimer = 0;
    }
    if (this._switchSyncTimer) {
      this.win.clearTimeout(this._switchSyncTimer);
      this._switchSyncTimer = 0;
    }
    if (this._layoutSyncRaf) {
      this.win.cancelAnimationFrame(this._layoutSyncRaf);
      this._layoutSyncRaf = 0;
    }
    this._flushLiveScrubToRoot();
    this._appliedRootVars.clear();
    this._appliedRootAttrs.clear();
    this._appliedTopbarKey = '';
    this._appliedOutlineKey = '';
    if (this._auxWrapEl) {
      this._auxWrapEl.removeAttribute('data-agy-lgc-aux-wrap');
      this._auxWrapEl = null;
    }
    if (this._convNavWrapEl) {
      this._convNavWrapEl.removeAttribute('data-agy-lgc-conv-nav-wrap');
      this._convNavWrapEl = null;
    }

    this._detachAllComposers();
    this._detachAllSidebars();
    this._detachAllDragItems();
    this._detachMenubarPill();
    this._detachTriSwitchStyle();
    this._syncReducedMotionStyle(false);
    this.settingsCtrl?.destroy();
    this.svgHost.destroy();

    const style = this.doc?.getElementById(DOM_IDS.styleTag);
    if (style && style.parentNode) style.parentNode.removeChild(style);

    const html = this.doc?.documentElement;
    if (html) {
      html.removeAttribute(DOM_IDS.attrActive);
      html.removeAttribute(DOM_IDS.attrTheme);
      html.removeAttribute(DOM_IDS.attrPerf);
      html.removeAttribute('data-agy-lgc-svg-refract');
      html.removeAttribute('data-agy-lgc-flow');
      html.removeAttribute(DOM_IDS.attrSidebarLens);
      html.removeAttribute(DOM_IDS.attrMenubarLens);
      html.removeAttribute(DOM_IDS.attrSidebarFloating);
      html.removeAttribute(DOM_IDS.attrSidebarRows);
      html.removeAttribute(DOM_IDS.attrGlobalAmbient);
      html.removeAttribute(DOM_IDS.attrGlobalConv);
      html.removeAttribute(DOM_IDS.attrGlobalModals);
      html.removeAttribute(DOM_IDS.attrGlobalPanes);
      html.removeAttribute(DOM_IDS.attrGlobalPages);
    }
  }
}

// --- module: src/ui/floating-control-center.mjs ---
// Independent Shadow-DOM Liquid Glass Floating Control Center (PART 06).
// Restrained Apple macOS / visionOS Control Center aesthetic — zero neon, zero emojis,
// quiet monochrome glass, 100% style-isolated from Antigravity host CSS.



function el(doc, tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? doc.createTextNode(child) : child);
  }
  return node;
}

function makeGlassGlyph(doc) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '13');
  svg.setAttribute('fill', 'none');
  const r1 = doc.createElementNS(ns, 'rect');
  r1.setAttribute('x', '2');
  r1.setAttribute('y', '4');
  r1.setAttribute('width', '12');
  r1.setAttribute('height', '8');
  r1.setAttribute('rx', '4');
  r1.setAttribute('stroke', 'currentColor');
  r1.setAttribute('stroke-width', '1.4');
  const c1 = doc.createElementNS(ns, 'circle');
  c1.setAttribute('cx', '10.5');
  c1.setAttribute('cy', '8');
  c1.setAttribute('r', '1.8');
  c1.setAttribute('fill', 'currentColor');
  svg.append(r1, c1);
  return svg;
}

const FCC_CSS = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483000;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", sans-serif;
  color-scheme: dark light;
  user-select: none;
  -webkit-font-smoothing: antialiased;
}

.fcc-root {
  position: fixed;
  top: 0;
  left: 0;
  will-change: transform;
  --bg: rgba(24, 25, 30, 0.72);
  --bg-card: rgba(255, 255, 255, 0.055);
  --bg-card-hover: rgba(255, 255, 255, 0.095);
  --border: rgba(255, 255, 255, 0.12);
  --fg: #f5f5f7;
  --muted: rgba(235, 235, 245, 0.56);
  --active-bg: rgba(255, 255, 255, 0.16);
  --active-border: rgba(255, 255, 255, 0.34);
  --switch-on: #f5f5f7;
  --switch-knob-on: #111114;
  --primary-bg: #f5f5f7;
  --primary-fg: #111114;
  --shadow: 0 20px 48px -12px rgba(0, 0, 0, 0.58), 0 4px 12px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.24);
}

.fcc-root[data-theme="light"] {
  --bg: rgba(250, 250, 252, 0.78);
  --bg-card: rgba(15, 23, 42, 0.042);
  --bg-card-hover: rgba(15, 23, 42, 0.075);
  --border: rgba(15, 23, 42, 0.09);
  --fg: #1d1d1f;
  --muted: rgba(29, 29, 31, 0.54);
  --active-bg: rgba(15, 23, 42, 0.085);
  --active-border: rgba(15, 23, 42, 0.22);
  --switch-on: #1d1d1f;
  --switch-knob-on: #ffffff;
  --primary-bg: #1d1d1f;
  --primary-fg: #ffffff;
  --shadow: 0 18px 42px -12px rgba(15, 23, 42, 0.15), 0 4px 10px rgba(15, 23, 42, 0.06), inset 0 1px 0.5px rgba(255, 255, 255, 0.92);
}

.fcc-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px 0 9px;
  border-radius: 999px;
  background: var(--bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  backdrop-filter: blur(26px) saturate(160%);
  -webkit-backdrop-filter: blur(26px) saturate(160%);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 560;
  letter-spacing: -0.01em;
  opacity: 0.78;
  cursor: grab;
  transition: opacity 160ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fcc-pill:hover {
  opacity: 1;
  transform: translateY(-1px);
}

.fcc-pill:active {
  cursor: grabbing;
  transform: scale(0.97);
}

.fcc-pill.disabled-state {
  opacity: 0.48;
}

.fcc-panel {
  width: 296px;
  border-radius: 20px;
  background: var(--bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  backdrop-filter: blur(34px) saturate(170%);
  -webkit-backdrop-filter: blur(34px) saturate(170%);
  color: var(--fg);
  overflow: hidden;
  animation: fcc-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes fcc-in {
  from { opacity: 0; transform: scale(0.96) translateY(-4px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.fcc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 13px 10px;
  border-bottom: 1px solid var(--border);
  cursor: grab;
}

.fcc-header:active {
  cursor: grabbing;
}

.fcc-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fcc-title {
  font-size: 12.5px;
  font-weight: 620;
  letter-spacing: -0.01em;
}

.fcc-win-actions {
  display: flex;
  gap: 4px;
}

.fcc-icon-btn {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--muted);
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}

.fcc-icon-btn:hover {
  background: var(--bg-card-hover);
  color: var(--fg);
}

.fcc-body {
  padding: 12px 13px 13px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  max-height: min(74vh, 500px);
  overflow-y: auto;
}

.fcc-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.fcc-toggle-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 540;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.fcc-toggle-card:hover {
  background: var(--bg-card-hover);
}

.fcc-toggle-card.active {
  background: var(--active-bg);
  border-color: var(--active-border);
}

.fcc-switch {
  width: 26px;
  height: 15px;
  border-radius: 999px;
  background: rgba(128, 128, 136, 0.32);
  position: relative;
  transition: background 160ms ease;
  flex-shrink: 0;
}

.fcc-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0,0,0,0.22);
  transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background 160ms ease;
}

.fcc-toggle-card.active .fcc-switch {
  background: var(--switch-on);
}

.fcc-toggle-card.active .fcc-switch::after {
  transform: translateX(11px);
  background: var(--switch-knob-on);
}

.fcc-section-label {
  font-size: 10.5px;
  font-weight: 580;
  color: var(--muted);
  margin-bottom: 5px;
}

.fcc-select {
  width: 100%;
  height: 30px;
  padding: 0 9px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--fg);
  font-size: 12px;
  outline: none;
  cursor: pointer;
}

.fcc-select option {
  background: #1c1d22;
  color: #f5f5f7;
}

.fcc-slider-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fcc-slider-head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
}

.fcc-slider-val {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.fcc-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: rgba(140, 140, 150, 0.28);
  outline: none;
  cursor: pointer;
}

.fcc-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.18);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
}

.fcc-footer-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  padding-top: 2px;
}

.fcc-btn {
  height: 30px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 580;
  cursor: pointer;
  transition: background 140ms ease, opacity 140ms ease;
}

.fcc-btn:hover {
  background: var(--bg-card-hover);
}

.fcc-btn.primary {
  background: var(--primary-bg);
  border-color: transparent;
  color: var(--primary-fg);
}

.fcc-btn.primary:hover {
  opacity: 0.9;
}

.fcc-hidden {
  display: none !important;
}
`;

class FloatingControlCenter {
  constructor({ win = window, doc = document, onPatch, onPreset, onReset, onOpenStudio }) {
    this.win = win;
    this.doc = doc;
    this.onPatch = onPatch;
    this.onPreset = onPreset;
    this.onReset = onReset;
    this.onOpenStudio = onOpenStudio;

    this.config = null;
    this.theme = 'dark';
    this.hostEl = null;
    this.shadow = null;
    this.rootEl = null;
    this.pillEl = null;
    this.panelEl = null;

    this._pos = { x: null, y: null };
    this._dragging = false;
    this._dragMoved = false;
    this._dragOffset = { x: 0, y: 0 };
    this._abort = new AbortController();
    this._controls = {};
  }

  mount(config, theme = 'dark') {
    this.config = config;
    this.theme = theme;
    if (!this.doc?.body) return;

    let host = this.doc.getElementById(DOM_IDS.controlCenterHost);
    if (host) host.remove();

    host = this.doc.createElement('div');
    host.id = DOM_IDS.controlCenterHost;
    host.setAttribute('data-agy-lgc-ignore', '1');
    this.hostEl = host;
    this.shadow = host.attachShadow({ mode: 'open' });

    const style = this.doc.createElement('style');
    style.textContent = FCC_CSS;
    this.shadow.appendChild(style);

    this._buildDom();
    this.doc.body.appendChild(host);
    this.update(config, theme);

    this.win.addEventListener('resize', () => this._clampAndPosition(), {
      passive: true,
      signal: this._abort.signal,
    });
  }

  _buildDom() {
    const d = this.doc;
    this.pillEl = el(d, 'button', {
      type: 'button',
      className: 'fcc-pill',
      title: 'Liquid Glass 控制中心 (可拖动 · Ctrl+Alt+G)',
      'aria-label': 'Open Liquid Glass Control Center',
    }, [makeGlassGlyph(d), el(d, 'span', { text: 'Glass' })]);

    this._attachDrag(this.pillEl, () => this._setExpanded(true));

    const titleWrap = el(d, 'div', { className: 'fcc-title-wrap' }, [
      makeGlassGlyph(d),
      el(d, 'div', { className: 'fcc-title', text: 'Liquid Glass' }),
    ]);

    const collapseBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-icon-btn',
      text: '−',
      title: '收起',
      onClick: (e) => {
        e.stopPropagation();
        this._setExpanded(false);
      },
    });
    const closeBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-icon-btn',
      text: '×',
      title: '隐藏 (Ctrl+Alt+G 重新打开)',
      onClick: (e) => {
        e.stopPropagation();
        this.onPatch?.({ controlCenter: { visible: false, expanded: false } });
      },
    });

    const header = el(d, 'div', { className: 'fcc-header' }, [
      titleWrap,
      el(d, 'div', { className: 'fcc-win-actions' }, [collapseBtn, closeBtn]),
    ]);
    this._attachDrag(header, null);

    const mkToggle = (key, label, onClick) => {
      const sw = el(d, 'span', { className: 'fcc-switch' });
      const card = el(d, 'button', {
        type: 'button',
        className: 'fcc-toggle-card',
        'data-fcc-toggle': key,
        onClick,
      }, [el(d, 'span', { text: label }), sw]);
      this._controls[`toggle_${key}`] = card;
      return card;
    };

    const togglesGrid = el(d, 'div', { className: 'fcc-grid-2' }, [
      mkToggle('enabled', '总开关', () => this.onPatch?.({ enabled: !this.config.enabled })),
      mkToggle('glass', '玻璃材质', () => this.onPatch?.({ glassEnabled: !this.config.glassEnabled })),
      mkToggle('refract', '动态折射', () =>
        this.onPatch?.({ refraction: { dynamicRefraction: !this.config.refraction.dynamicRefraction } }),
      ),
      mkToggle('sizing', '智能尺寸', () =>
        this.onPatch?.({ sizing: { autoExpand: !this.config.sizing.autoExpand } }),
      ),
    ]);

    const sidebarToggle = mkToggle('sidebar', '左侧边栏同款液态玻璃', () =>
      this.onPatch?.({ sidebar: { enabled: !(this.config.sidebar?.enabled !== false) } }),
    );
    sidebarToggle.style.width = '100%';

    const globalToggle = mkToggle('global', '全局界面液态玻璃覆盖', () => {
      const curOn =
        this.config.globalSurfaces?.conversationStream !== false &&
        this.config.globalSurfaces?.modalsAndPopovers !== false;
      const next = !curOn;
      this.onPatch?.({
        globalSurfaces: {
          ambientBackdrop: next,
          conversationStream: next,
          modalsAndPopovers: next,
          workbenchPanes: next,
          secondaryPages: next,
          microAnimations: next,
        },
      });
    });
    globalToggle.style.width = '100%';

    const switcherGrid = el(d, 'div', { className: 'fcc-grid-2' }, [
      mkToggle('sw_sb_lens', '任务栏拖动胶囊', () =>
        this.onPatch?.({
          sessionSwitcher: { sidebarLensEnabled: !(this.config.sessionSwitcher?.sidebarLensEnabled !== false) },
        }),
      ),
      mkToggle('sw_mb_lens', '菜单栏拖动胶囊', () =>
        this.onPatch?.({
          sessionSwitcher: { menubarLensEnabled: !(this.config.sessionSwitcher?.menubarLensEnabled !== false) },
        }),
      ),
    ]);

    const presetSelect = el(d, 'select', {
      className: 'fcc-select',
      'aria-label': 'Select Liquid Glass Preset',
      onChange: (e) => this.onPreset?.(e.target.value),
    });
    this._controls.presetSelect = presetSelect;
    const presetBox = el(d, 'div', {}, [
      el(d, 'div', { className: 'fcc-section-label', text: '预设风格' }),
      presetSelect,
    ]);

    const mkSlider = (id, label, min, max, unit, onInput) => {
      const valSpan = el(d, 'span', { className: 'fcc-slider-val', text: '' });
      let pendingVal = null;
      let sliderRaf = 0;
      const flush = () => {
        sliderRaf = 0;
        if (pendingVal !== null) {
          const v = pendingVal;
          pendingVal = null;
          onInput(v, true);
        }
      };
      const input = el(d, 'input', {
        type: 'range',
        className: 'fcc-range',
        min: String(min),
        max: String(max),
        onInput: (e) => {
          const n = Number(e.target.value);
          valSpan.textContent = `${n}${unit}`;
          pendingVal = n;
          if (!sliderRaf) sliderRaf = this.win.requestAnimationFrame(flush);
        },
        onChange: (e) => {
          if (sliderRaf) {
            this.win.cancelAnimationFrame(sliderRaf);
            sliderRaf = 0;
          }
          pendingVal = null;
          const n = Number(e.target.value);
          valSpan.textContent = `${n}${unit}`;
          onInput(n, false);
        },
      });
      this._controls[`slider_${id}`] = { input, valSpan, unit };
      return el(d, 'div', { className: 'fcc-slider-row' }, [
        el(d, 'div', { className: 'fcc-slider-head' }, [
          el(d, 'span', { text: label }),
          valSpan,
        ]),
        input,
      ]);
    };

    const sliders = el(d, 'div', { style: 'display:flex;flex-direction:column;gap:9px;' }, [
      mkSlider('opacity', '玻璃浓度', 0, 100, '%', (v, live) => this.onPatch?.({ material: { opacity: v } }, { liveScrub: live })),
      mkSlider('blur', '背景模糊', 0, 50, 'px', (v, live) => this.onPatch?.({ material: { blur: v } }, { liveScrub: live })),
      mkSlider('maxWidth', '最大宽度', 420, 1400, 'px', (v, live) => this.onPatch?.({ sizing: { maxWidth: v } }, { liveScrub: live })),
      mkSlider('minHeight', '初始高度', 40, 160, 'px', (v, live) => this.onPatch?.({ sizing: { minHeight: v } }, { liveScrub: live })),
    ]);

    const openStudioBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-btn primary',
      text: '完整设置面板',
      onClick: () => this.onOpenStudio?.(),
    });
    const resetBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-btn',
      text: '默认',
      onClick: () => this.onReset?.(),
    });
    const footerActions = el(d, 'div', { className: 'fcc-footer-actions' }, [openStudioBtn, resetBtn]);

    const body = el(d, 'div', { className: 'fcc-body' }, [
      togglesGrid,
      sidebarToggle,
      globalToggle,
      switcherGrid,
      presetBox,
      sliders,
      footerActions,
    ]);

    this.panelEl = el(d, 'div', { className: 'fcc-panel fcc-hidden' }, [header, body]);
    this.rootEl = el(d, 'div', { className: 'fcc-root', 'data-theme': this.theme }, [
      this.pillEl,
      this.panelEl,
    ]);
    this.shadow.appendChild(this.rootEl);
  }

  _attachDrag(handleEl, onClickWithoutDrag) {
    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest && e.target.closest('.fcc-icon-btn')) return;
      this._dragging = true;
      this._dragMoved = false;
      const cur = this._getCurrentXY();
      this._dragOffset = { x: e.clientX - cur.x, y: e.clientY - cur.y };
      const startX = e.clientX;
      const startY = e.clientY;
      try {
        handleEl.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      const onMove = (ev) => {
        if (!this._dragging) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) {
          this._dragMoved = true;
        }
        if (this._dragMoved) {
          this._pos.x = ev.clientX - this._dragOffset.x;
          this._pos.y = ev.clientY - this._dragOffset.y;
          this._clampAndPosition();
        }
      };

      const onUp = () => {
        if (!this._dragging) return;
        this._dragging = false;
        handleEl.removeEventListener('pointermove', onMove);
        handleEl.removeEventListener('pointerup', onUp);
        handleEl.removeEventListener('pointercancel', onUp);
        if (this._dragMoved) {
          const clamped = this._clampAndPosition();
          this.onPatch?.({ controlCenter: { x: clamped.x, y: clamped.y } });
        } else if (typeof onClickWithoutDrag === 'function') {
          onClickWithoutDrag();
        }
      };

      handleEl.addEventListener('pointermove', onMove);
      handleEl.addEventListener('pointerup', onUp);
      handleEl.addEventListener('pointercancel', onUp);
    });
  }

  _setExpanded(expanded) {
    this.onPatch?.({ controlCenter: { expanded: Boolean(expanded), visible: true } });
  }

  _getCurrentXY() {
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 800;
    const expanded = Boolean(this.config?.controlCenter?.expanded);
    const activeEl = expanded ? this.panelEl : this.pillEl;
    const rect = activeEl?.getBoundingClientRect?.() || { width: expanded ? 296 : 84, height: 30 };
    const w = Math.max(rect.width, expanded ? 296 : 78);
    const h = Math.max(rect.height, 30);
    const hasCustomPos = typeof this.config?.controlCenter?.x === 'number' && typeof this.config?.controlCenter?.y === 'number';
    if (this._dragging || hasCustomPos) {
      const x = typeof this._pos.x === 'number' ? this._pos.x : vw - w - 18;
      const y = typeof this._pos.y === 'number' ? this._pos.y : 68;
      return { x, y };
    }
    return { x: vw - w - 18, y: Math.min(72, Math.max(14, vh - h - 18)) };
  }

  _clampAndPosition() {
    if (!this.rootEl) return { x: 20, y: 20 };
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 800;
    const expanded = Boolean(this.config?.controlCenter?.expanded);
    const activeEl = expanded ? this.panelEl : this.pillEl;
    const rect = activeEl?.getBoundingClientRect?.() || { width: expanded ? 296 : 84, height: 30 };
    const w = Math.max(rect.width, expanded ? 296 : 78);
    const h = Math.max(rect.height, 30);

    const hasCustomPos = typeof this.config?.controlCenter?.x === 'number' && typeof this.config?.controlCenter?.y === 'number';
    const rawX = this._dragging || hasCustomPos ? (typeof this._pos.x === 'number' ? this._pos.x : vw - w - 18) : vw - w - 18;
    const rawY = this._dragging || hasCustomPos ? (typeof this._pos.y === 'number' ? this._pos.y : 68) : Math.min(72, Math.max(14, vh - h - 18));
    const x = Math.round(Math.min(Math.max(12, rawX), Math.max(12, vw - w - 12)));
    const y = Math.round(Math.min(Math.max(12, rawY), Math.max(12, vh - h - 12)));
    this._pos = { x, y };
    const tf = `translate3d(${x}px, ${y}px, 0)`;
    if (this.rootEl.style.transform !== tf) {
      this.rootEl.style.transform = tf;
    }
    return { x, y };
  }

  update(config, theme = this.theme) {
    this.config = config;
    this.theme = theme;
    if (!this.rootEl) return;

    this.rootEl.setAttribute('data-theme', theme);
    const cc = config.controlCenter || {};
    this.rootEl.classList.toggle('fcc-hidden', cc.visible === false);

    if (typeof cc.x === 'number' && typeof cc.y === 'number' && !this._dragging) {
      this._pos = { x: cc.x, y: cc.y };
    }

    const expanded = Boolean(cc.expanded);
    this.pillEl.classList.toggle('fcc-hidden', expanded);
    this.pillEl.classList.toggle('disabled-state', !config.enabled);
    this.panelEl.classList.toggle('fcc-hidden', !expanded);

    this._controls.toggle_enabled.classList.toggle('active', Boolean(config.enabled));
    this._controls.toggle_glass.classList.toggle('active', Boolean(config.glassEnabled));
    this._controls.toggle_refract.classList.toggle('active', Boolean(config.refraction?.dynamicRefraction));
    this._controls.toggle_sizing.classList.toggle('active', Boolean(config.sizing?.autoExpand));
    this._controls.toggle_sidebar?.classList.toggle('active', config.sidebar?.enabled !== false);
    this._controls.toggle_global?.classList.toggle(
      'active',
      config.globalSurfaces?.conversationStream !== false && config.globalSurfaces?.modalsAndPopovers !== false,
    );
    this._controls.toggle_sw_sb_lens?.classList.toggle('active', config.sessionSwitcher?.sidebarLensEnabled !== false);
    this._controls.toggle_sw_mb_lens?.classList.toggle('active', config.sessionSwitcher?.menubarLensEnabled !== false);

    const presets = getAllPresets(config);
    const sel = this._controls.presetSelect;
    const sig = presets.map((p) => `${p.id}:${p.name}`).join('|');
    if (sel.dataset.sig !== sig) {
      while (sel.firstChild) sel.removeChild(sel.firstChild);
      for (const p of presets) {
        const opt = this.doc.createElement('option');
        opt.value = p.id;
        opt.textContent = p.builtin ? p.name : `Custom · ${p.name}`;
        sel.appendChild(opt);
      }
      sel.dataset.sig = sig;
    }
    sel.value = config.activePresetId || 'apple-dark-glass';

    const syncSlider = (id, val) => {
      const c = this._controls[`slider_${id}`];
      if (!c) return;
      c.input.value = String(val);
      c.valSpan.textContent = `${val}${c.unit}`;
    };
    syncSlider('opacity', config.material.opacity);
    syncSlider('blur', config.material.blur);
    syncSlider('maxWidth', config.sizing.maxWidth);
    syncSlider('minHeight', config.sizing.minHeight);

    const posKey = `${expanded ? 1 : 0}:${cc.visible === false ? 0 : 1}:${cc.x ?? 'a'}:${cc.y ?? 'a'}:${this.win.innerWidth || 0}:${this.win.innerHeight || 0}`;
    if (posKey !== this._lastPosKey && !this._clampRaf) {
      this._lastPosKey = posKey;
      this._clampRaf = this.win.requestAnimationFrame(() => {
        this._clampRaf = 0;
        this._clampAndPosition();
      });
    }
  }

  destroy() {
    if (this._clampRaf) {
      this.win.cancelAnimationFrame(this._clampRaf);
      this._clampRaf = 0;
    }
    this._abort.abort();
    if (this.hostEl && this.hostEl.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
    }
    this.hostEl = null;
    this.shadow = null;
    this.rootEl = null;
  }
}

// --- module: src/ui/session-switcher.mjs ---
// Apple Liquid Glass Draggable Session Switcher (Top Navigation + Bottom Taskbar Dock).
// Built inside isolated Shadow DOM roots sharing computed optical tokens with Liquid Glass Chat Input.
// Implements:
// - Top Bar (Recent + Active conversations, horizontal overflow scroll, live click & drag switch)
// - Bottom Taskbar (Favorites ★ + Recent, custom ordering, drag-to-reorder & drag-to-switch)
// - Draggable Liquid Glass Capsule with viscoelastic follow, velocity stretch, inertia glide,
//   magnetic target snap, adjacent-capsule liquid fusion bridge, directional Fresnel rim light,
//   and scoped SVG displacement refraction without cross-document paint thrash.





const SW_RUNWAY_TRAVEL_MS = 280;
const SW_RUNWAY_DELAY_MS = 130;

/**
 * Pure two-layer linear runway kinematics for the bottom floating navigation bar.
 * Unified timeline tMs in [0, travelMs + delayMs]:
 * - tMs = totalMs -> fully visible/expanded
 * - tMs = 0       -> fully retracted right-to-left & hidden
 * Retracting (totalMs -> 0): Layer 2 items pull leftward first while Layer 1 glass track holds,
 *   then both retract right-to-left at identical linear velocity until vanished.
 * Restoring (0 -> totalMs): Layer 1 glass track rolls out left-to-right first,
 *   then Layer 2 items roll out along the laid glass track at identical linear velocity.
 */
function computeBottomRunwayFrame({
  tMs = 0,
  travelMs = SW_RUNWAY_TRAVEL_MS,
  delayMs = SW_RUNWAY_DELAY_MS,
  fullWidthPx = 640,
} = {}) {
  const safeTravel = Math.max(80, Number(travelMs) || SW_RUNWAY_TRAVEL_MS);
  const safeDelay = Math.max(0, Number(delayMs) || SW_RUNWAY_DELAY_MS);
  const totalMs = safeTravel + safeDelay;
  const fullW = Math.max(0, Number(fullWidthPx) || 0);
  const t = clamp(Number(tMs) || 0, 0, totalMs);

  const glassProgress = clamp(t / safeTravel, 0, 1);
  const itemsProgress = clamp((t - safeDelay) / safeTravel, 0, 1);

  const glassWidthPx = fullW * glassProgress;
  const itemsTranslateXPx = -fullW * (1 - itemsProgress);
  const trayOpacity = glassProgress >= 0.16 ? 1 : glassProgress / 0.16;
  const itemsOpacity = itemsProgress >= 0.12 ? 1 : itemsProgress / 0.12;

  return {
    tMs: t,
    totalMs,
    glassProgress,
    itemsProgress,
    glassWidthPx,
    itemsTranslateXPx,
    trayOpacity,
    itemsOpacity,
  };
}

function el(doc, tag, attrs = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? doc.createTextNode(child) : child);
  }
  return node;
}

function makeStarIcon(doc, filled = false) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '11');
  svg.setAttribute('height', '11');
  const p = doc.createElementNS(ns, 'path');
  p.setAttribute('d', 'M8 1.6l1.95 3.95 4.35.63-3.15 3.07.74 4.34L8 11.54 4.11 13.59l.74-4.34L1.7 6.18l4.35-.63L8 1.6z');
  p.setAttribute('fill', filled ? 'currentColor' : 'none');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.35');
  p.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(p);
  return svg;
}

function makeReorderIcon(doc) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('fill', 'none');
  const p = doc.createElementNS(ns, 'path');
  p.setAttribute('d', 'M5 3v10M5 3L3 5M5 3l2 2M11 13V3M11 13l-2-2M11 13l2-2');
  p.setAttribute('stroke', 'currentColor');
  p.setAttribute('stroke-width', '1.4');
  p.setAttribute('stroke-linecap', 'round');
  p.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(p);
  return svg;
}

function createScopedRefractionSvg(doc, filterId, bevelRatio = 0.22) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';

  const defs = doc.createElementNS(ns, 'defs');
  const filter = doc.createElementNS(ns, 'filter');
  filter.setAttribute('id', filterId);
  filter.setAttribute('x', '0%');
  filter.setAttribute('y', '0%');
  filter.setAttribute('width', '100%');
  filter.setAttribute('height', '100%');
  filter.setAttribute('color-interpolation-filters', 'sRGB');

  let href = '';
  try {
    const size = 96;
    const c = doc.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      const img = ctx.createImageData(size, size);
      const d = img.data;
      const b = clamp(bevelRatio, 0.1, 0.35);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const nx = (x / (size - 1)) * 2 - 1;
          const ny = (y / (size - 1)) * 2 - 1;
          const distEdge = Math.min(1 - Math.abs(nx), 1 - Math.abs(ny));
          let dispX = 0;
          let dispY = 0;
          if (distEdge < b * 2) {
            const norm = 1 - distEdge / (b * 2);
            const curve = Math.sin(norm * Math.PI * 0.5);
            const len = Math.hypot(nx, ny) || 1;
            dispX = (nx / len) * curve;
            dispY = (ny / len) * curve;
          }
          const idx = (y * size + x) * 4;
          d[idx] = clamp(Math.round(128 + dispX * 127), 0, 255);
          d[idx + 1] = clamp(Math.round(128 + dispY * 127), 0, 255);
          d[idx + 2] = 128;
          d[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      href = c.toDataURL('image/png');
    }
  } catch {
    href = '';
  }

  const feImg = doc.createElementNS(ns, 'feImage');
  feImg.setAttribute('result', 'dispMap');
  feImg.setAttribute('preserveAspectRatio', 'none');
  if (href) {
    feImg.setAttribute('href', href);
    feImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', href);
  }

  const disp = doc.createElementNS(ns, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'dispMap');
  disp.setAttribute('scale', '10');
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');

  filter.append(feImg, disp);
  defs.appendChild(filter);
  svg.appendChild(defs);
  return { svg, disp };
}

const SW_CSS = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147482800;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", sans-serif;
  color-scheme: dark light;
  user-select: none;
  pointer-events: none;
  -webkit-font-smoothing: antialiased;
}

* {
  box-sizing: border-box;
}

.sw-wrap {
  position: fixed;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
  transition: left 180ms cubic-bezier(0.22, 1, 0.36, 1), width 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
}

.sw-wrap.hidden {
  opacity: 0;
  visibility: hidden;
}

.sw-tray {
  position: relative;
  display: inline-flex;
  align-items: center;
  max-width: var(--sw-bar-max-w, 100%);
  padding: 4px;
  border-radius: 999px;
  pointer-events: auto;
  border: 1px solid var(--sw-hairline, rgba(255, 255, 255, 0.14));
  background: var(--sw-tray-bg, rgba(24, 26, 32, 0.42));
  -webkit-backdrop-filter: var(--sw-tray-filter, blur(24px) saturate(155%));
  backdrop-filter: var(--sw-tray-filter, blur(24px) saturate(155%));
  box-shadow:
    0 12px 32px -12px rgba(0, 0, 0, 0.48),
    0 2px 8px rgba(0, 0, 0, 0.22),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.24),
    inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.08);
  color: var(--sw-fg, rgba(245, 245, 247, 0.92));
  overflow: visible;
  transition: max-width 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms ease, box-shadow 160ms ease;
}

.sw-tray[data-reorder-mode="1"] {
  border-style: dashed;
  border-color: rgba(255, 255, 255, 0.36);
}

.sw-tray-sheen {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(95% 65% at 50% 0%, rgba(255, 255, 255, 0.11) 0%, transparent 65%);
}

.sw-scroll {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--sw-gap, 8px);
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  padding: 1px 2px;
  max-width: 100%;
  scroll-behavior: auto;
}

.sw-scroll[data-overflow="1"] {
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 14px, #000 calc(100% - 14px), transparent 100%);
  mask-image: linear-gradient(90deg, transparent 0%, #000 14px, #000 calc(100% - 14px), transparent 100%);
}

.sw-scroll::-webkit-scrollbar {
  display: none;
}

/* Floating Draggable Liquid Glass Capsule + Adjacent Liquid Fusion Bridge */
.sw-fusion-bridge {
  position: absolute;
  top: 2px;
  left: 0;
  height: var(--sw-cap-h, 32px);
  border-radius: 999px;
  pointer-events: none;
  z-index: 1;
  opacity: 0;
  background: var(--sw-fusion-bg, radial-gradient(ellipse at center, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.04) 70%, transparent 100%));
  filter: blur(5px);
  transform-origin: left center;
  contain: layout style;
}

.sw-lens {
  position: absolute;
  top: 1px;
  left: 0;
  height: var(--sw-cap-h, 32px);
  border-radius: 999px;
  pointer-events: none;
  z-index: 2;
  background: var(--sw-lens-bg, linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.11) 100%));
  -webkit-backdrop-filter: var(--sw-lens-filter, blur(18px) saturate(165%));
  backdrop-filter: var(--sw-lens-filter, blur(18px) saturate(165%));
  box-shadow:
    0 6px 18px -6px rgba(0, 0, 0, 0.44),
    inset 0 1px 0.8px rgba(255, 255, 255, 0.44),
    inset 0 -0.5px 0.5px rgba(255, 255, 255, 0.14);
  transform-origin: center center;
  backface-visibility: hidden;
  contain: layout style;
}

.sw-lens[data-dragging="1"] {
  z-index: 6;
  will-change: transform, width;
  box-shadow:
    0 14px 30px -8px rgba(0, 0, 0, 0.58),
    inset 0 1.2px 1px rgba(255, 255, 255, 0.60);
}

.sw-lens-rim {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  background: linear-gradient(
    var(--sw-light-angle, 135deg),
    rgba(255, 255, 255, 0.68) 0%,
    rgba(255, 255, 255, 0.18) 28%,
    rgba(255, 255, 255, 0.04) 55%,
    rgba(255, 255, 255, 0.20) 84%,
    rgba(255, 255, 255, 0.52) 100%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}

.sw-lens-spot {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(
    110px circle at var(--sw-spot-x, 50%) var(--sw-spot-y, 28%),
    rgba(255, 255, 255, var(--sw-spot-alpha, 0.16)) 0%,
    transparent 70%
  );
}

.sw-divider {
  flex: 0 0 1px;
  width: 1px;
  height: 16px;
  margin: 0 2px;
  background: var(--sw-hairline, rgba(255, 255, 255, 0.16));
  border-radius: 1px;
}

.sw-pill {
  position: relative;
  z-index: 3;
  flex: 0 0 auto;
  width: var(--sw-cap-w, 148px);
  height: var(--sw-cap-h, 32px);
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sw-fg-muted, rgba(245, 245, 247, 0.72));
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: grab;
  font-size: var(--sw-font-size, 12px);
  font-weight: 500;
  letter-spacing: -0.008em;
  outline: none;
  touch-action: none;
  backface-visibility: hidden;
  will-change: transform;
  transition:
    width var(--sw-anim-fast, 160ms) cubic-bezier(0.22, 1, 0.36, 1),
    height var(--sw-anim-fast, 160ms) cubic-bezier(0.22, 1, 0.36, 1),
    color var(--sw-anim-fast, 150ms) ease,
    border-color var(--sw-anim-fast, 150ms) ease,
    background var(--sw-anim-fast, 150ms) ease,
    transform var(--sw-anim-fast, 160ms) cubic-bezier(0.22, 1, 0.36, 1);
}

.sw-wrap[data-compact="1"] .sw-pill {
  padding: 0 8px;
  gap: 5px;
}

.sw-wrap[data-hide-time="1"] .sw-time {
  display: none;
}

.sw-wrap[data-hide-mode-label="1"] .sw-mode-label {
  display: none;
}

.sw-pill:active {
  cursor: grabbing;
}

.sw-pill:hover {
  color: var(--sw-fg, rgba(255, 255, 255, 0.95));
  background: rgba(255, 255, 255, 0.06);
}

.sw-pill[data-active="1"] {
  color: var(--sw-fg, rgba(255, 255, 255, 0.98));
  font-weight: 600;
}

.sw-pill[data-target="1"] {
  color: var(--sw-fg, #ffffff);
  background: rgba(255, 255, 255, 0.10);
  border-color: var(--sw-rim-bright, rgba(255, 255, 255, 0.44));
  box-shadow: inset 0 1px 0.6px rgba(255, 255, 255, 0.30);
}

.sw-pill[data-reordering="1"] {
  z-index: 8;
  background: var(--sw-lens-bg, rgba(255, 255, 255, 0.18));
  border-color: rgba(255, 255, 255, 0.45);
  box-shadow: 0 10px 24px -6px rgba(0, 0, 0, 0.5);
}

.sw-dot {
  flex: 0 0 auto;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: currentColor;
  opacity: 0.38;
  transition: opacity 150ms ease, transform 150ms ease;
}

.sw-pill[data-active="1"] .sw-dot {
  opacity: 0.95;
  transform: scale(1.18);
  box-shadow: 0 0 6px rgba(255, 255, 255, 0.45);
}

.sw-pill[data-running="1"] .sw-dot {
  opacity: 0.95;
  animation: swPulse 1.8s ease-in-out infinite;
}

@keyframes swPulse {
  0%, 100% { transform: scale(1); opacity: 0.65; }
  50% { transform: scale(1.38); opacity: 1; }
}

.sw-star {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  opacity: 0.78;
}

.sw-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

.sw-time {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  opacity: 0.56;
}

.sw-mode-btn {
  flex: 0 0 auto;
  height: calc(var(--sw-cap-h, 32px) - 4px);
  padding: 0 9px;
  margin-left: 2px;
  margin-right: 2px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sw-fg-muted, rgba(245, 245, 247, 0.65));
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  pointer-events: auto;
  transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
}

.sw-mode-btn:hover,
.sw-mode-btn[data-on="1"] {
  background: rgba(255, 255, 255, 0.12);
  color: var(--sw-fg, rgba(255, 255, 255, 0.96));
  border-color: var(--sw-hairline, rgba(255, 255, 255, 0.22));
}

/* Hover & Drag Target Smart Preview Popover */
.sw-preview {
  position: absolute;
  left: 50%;
  min-width: 196px;
  max-width: 300px;
  padding: 8px 11px;
  border-radius: 14px;
  border: 1px solid var(--sw-hairline, rgba(255, 255, 255, 0.18));
  background: var(--sw-preview-bg, rgba(20, 22, 28, 0.78));
  -webkit-backdrop-filter: blur(24px) saturate(165%);
  backdrop-filter: blur(24px) saturate(165%);
  box-shadow:
    0 16px 38px -10px rgba(0, 0, 0, 0.56),
    inset 0 1px 0.6px rgba(255, 255, 255, 0.26);
  color: var(--sw-fg, #f5f5f7);
  pointer-events: auto;
  opacity: 0;
  transform: translate3d(-50%, 4px, 0) scale(0.96);
  transition: opacity 150ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1), left 110ms ease;
  z-index: 20;
}

.sw-preview[data-pos="bottom"] {
  bottom: calc(100% + 10px);
}

.sw-preview[data-pos="top"] {
  top: calc(100% + 10px);
  transform: translate3d(-50%, -4px, 0) scale(0.96);
}

.sw-preview[data-visible="1"] {
  opacity: 1;
  transform: translate3d(-50%, 0, 0) scale(1);
}

.sw-pv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sw-pv-title {
  font-size: 12px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sw-pv-fav {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--sw-hairline, rgba(255, 255, 255, 0.18));
  background: rgba(255, 255, 255, 0.08);
  color: var(--sw-fg, #f5f5f7);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
}

.sw-pv-fav:hover {
  background: rgba(255, 255, 255, 0.18);
}

.sw-pv-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: 3px;
  font-size: 10.5px;
  opacity: 0.68;
}

.sw-pv-snippet {
  margin-top: 4px;
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.78;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Light theme surface adaptation */
.sw-wrap[data-theme="light"] .sw-tray {
  background: var(--sw-tray-bg, rgba(255, 255, 255, 0.62));
  border-color: rgba(15, 23, 42, 0.12);
  box-shadow:
    0 10px 28px -10px rgba(15, 23, 42, 0.16),
    inset 0 1px 0.8px rgba(255, 255, 255, 0.92);
  color: rgba(17, 24, 39, 0.92);
}

.sw-wrap[data-theme="light"] .sw-lens {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(242, 244, 248, 0.76) 100%);
  box-shadow:
    0 6px 16px -6px rgba(15, 23, 42, 0.18),
    inset 0 1px 0.8px #ffffff;
}

.sw-wrap[data-theme="light"] .sw-pill {
  color: rgba(17, 24, 39, 0.68);
}

.sw-wrap[data-theme="light"] .sw-pill[data-active="1"],
.sw-wrap[data-theme="light"] .sw-pill[data-target="1"],
.sw-wrap[data-theme="light"] .sw-pill:hover {
  color: #0f172a;
}

.sw-wrap[data-theme="light"] .sw-preview {
  background: rgba(255, 255, 255, 0.86);
  border-color: rgba(15, 23, 42, 0.12);
  color: #0f172a;
  box-shadow: 0 14px 30px -10px rgba(15, 23, 42, 0.18), inset 0 1px 0 #ffffff;
}

.sw-wrap[data-theme="light"] .sw-pv-fav {
  color: #0f172a;
  border-color: rgba(15, 23, 42, 0.14);
  background: rgba(15, 23, 42, 0.05);
}
`;

/**
 * A single Shadow-DOM Liquid Glass Draggable Capsule Bar (top OR bottom).
 */
class LiquidCapsuleBar {
  constructor({
    doc,
    win,
    hostId,
    position, // 'top' | 'bottom'
    allowReorder = false,
    onSwitch,
    onToggleFavorite,
    onReorder,
    onToggleReorderMode,
  }) {
    this.doc = doc;
    this.win = win;
    this.hostId = hostId;
    this.position = position;
    this.allowReorder = allowReorder;
    this.onSwitch = onSwitch;
    this.onToggleFavorite = onToggleFavorite;
    this.onReorder = onReorder;
    this.onToggleReorderMode = onToggleReorderMode;

    this.hostEl = null;
    this.shadow = null;
    this.wrapEl = null;
    this.trayEl = null;
    this.scrollEl = null;
    this.lensEl = null;
    this.bridgeEl = null;
    this.previewEl = null;
    this.modeBtnEl = null;
    this.dispEl = null;
    this.filterId = `sw-refract-${position}`;

    this.config = null;
    this.theme = 'dark';
    this.sessions = [];
    this.pillEls = [];
    this.pillSlots = []; // cached { id, left, width, centerX } in scroll coordinates

    // Spring physics state for the floating Liquid Glass Lens
    this.activeId = null;
    this.targetId = null;
    this.hoverId = null;
    this.isDragging = false;
    this.dragActivated = false;
    this.reorderMode = false;
    this.reorderSourceIdx = -1;
    this.reorderHoverIdx = -1;

    this._lx = 0;
    this._ly = 0;
    this._lw = 148;
    this._vx = 0;
    this._vy = 0;
    this._vw = 0;
    this._targetX = 0;
    this._targetY = 0;
    this._targetW = 148;
    this._svx = 0;
    this._svy = 0;
    this._lightAngle = 135;
    this._spotX = 50;
    this._spotY = 25;
    this._spotAlpha = 0.14;

    this._startClientX = 0;
    this._startClientY = 0;
    this._lastClientX = 0;
    this._lastClientY = 0;
    this._lastPtrTs = 0;
    this._dragStartLensX = 0;
    this._dragStartScroll = 0;
    this._pointerId = null;
    this._lastDynDisp = -1;
    this._lastDispTs = 0;

    this._raf = 0;
    this._lastFrameTs = 0;
    this._hidePreviewTimer = 0;
    this._abort = new AbortController();

    // Two-layer linear runway retraction state (right-to-left retract when Settings opens)
    this._runwayRetracted = false;
    this._runwayState = 'expanded'; // 'expanded' | 'retracting' | 'retracted' | 'expanding'
    this._runwayTravelMs = SW_RUNWAY_TRAVEL_MS;
    this._runwayDelayMs = SW_RUNWAY_DELAY_MS;
    this._runwayTMs = SW_RUNWAY_TRAVEL_MS + SW_RUNWAY_DELAY_MS;
    this._runwayFullW = 0;
    this._runwayLeftPad = 0;
    this._runwayRaf = 0;
    this._runwayLastTs = 0;

    this._tick = this._tick.bind(this);
    this._onWinMove = this._onWinMove.bind(this);
    this._onWinUp = this._onWinUp.bind(this);
  }

  mount() {
    if (this.hostEl && this.hostEl.isConnected) return;
    if (this._abort.signal.aborted) {
      this._abort = new AbortController();
    }
    const old = this.doc.getElementById(this.hostId);
    if (old) old.remove();

    this.hostEl = this.doc.createElement('div');
    this.hostEl.id = this.hostId;
    this.shadow = this.hostEl.attachShadow({ mode: 'open' });

    const style = el(this.doc, 'style', { text: SW_CSS });
    const refract = createScopedRefractionSvg(this.doc, this.filterId, 0.22);
    this.dispEl = refract.disp;

    this.bridgeEl = el(this.doc, 'div', { className: 'sw-fusion-bridge', 'aria-hidden': 'true' });
    this.lensEl = el(this.doc, 'div', { className: 'sw-lens', 'aria-hidden': 'true' }, [
      el(this.doc, 'div', { className: 'sw-lens-spot' }),
      el(this.doc, 'div', { className: 'sw-lens-rim' }),
    ]);

    this.scrollEl = el(this.doc, 'div', { className: 'sw-scroll' }, [this.bridgeEl, this.lensEl]);
    this.scrollEl.addEventListener(
      'wheel',
      (e) => {
        if (this.scrollEl.scrollWidth > this.scrollEl.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          this.scrollEl.scrollLeft += e.deltaY * 0.85;
          this._measureSlots();
        }
      },
      { passive: false, signal: this._abort.signal },
    );

    const trayKids = [el(this.doc, 'div', { className: 'sw-tray-sheen' }), this.scrollEl];
    if (this.allowReorder) {
      this.modeLabelEl = el(this.doc, 'span', { className: 'sw-mode-label', text: '排序' });
      this.modeBtnEl = el(
        this.doc,
        'button',
        {
          type: 'button',
          className: 'sw-mode-btn',
          title: '默认拖动即可切换会话；点击此处（或按住 Alt 拖动）调整胶囊排序',
          onClick: () => this.onToggleReorderMode?.(),
        },
        [makeReorderIcon(this.doc), this.modeLabelEl],
      );
      trayKids.push(this.modeBtnEl);
    }

    this.trayEl = el(this.doc, 'div', { className: 'sw-tray' }, trayKids);
    this.previewEl = el(this.doc, 'div', {
      className: 'sw-preview',
      'data-pos': this.position,
      'data-visible': '0',
    });

    this.wrapEl = el(this.doc, 'div', { className: 'sw-wrap', 'data-pos': this.position }, [
      this.previewEl,
      this.trayEl,
    ]);

    this.shadow.append(style, refract.svg, this.wrapEl);
    (this.doc.body || this.doc.documentElement).appendChild(this.hostEl);
    if (this._runwayRetracted) {
      this._runwayTMs = 0;
      this._runwayState = 'retracted';
      this._applyRunwayFrame(0, true);
    }
  }

  setAnchorRect({ left, width, top = null, bottom = null, visible = true }) {
    if (!this.wrapEl) return;
    const nextLeft = Math.round(left);
    const nextWidth = Math.max(120, Math.round(width));
    const nextTop = top !== null ? Math.round(top) : null;
    const nextBottom = top === null && bottom !== null ? Math.round(bottom) : null;
    const nextVis = Boolean(visible);

    const prev = this._appliedAnchor;
    const changed =
      !prev ||
      Math.abs(prev.left - nextLeft) >= 1 ||
      Math.abs(prev.width - nextWidth) >= 1 ||
      prev.top !== nextTop ||
      prev.bottom !== nextBottom ||
      prev.visible !== nextVis;

    if (changed) {
      this._appliedAnchor = { left: nextLeft, width: nextWidth, top: nextTop, bottom: nextBottom, visible: nextVis };
      this._anchorWidth = nextWidth;
      this.wrapEl.style.left = `${nextLeft}px`;
      this.wrapEl.style.width = `${nextWidth}px`;
      if (nextTop !== null) {
        this.wrapEl.style.top = `${nextTop}px`;
        this.wrapEl.style.bottom = 'auto';
      } else if (nextBottom !== null) {
        this.wrapEl.style.bottom = `${nextBottom}px`;
        this.wrapEl.style.top = 'auto';
      }
      this.wrapEl.classList.toggle('hidden', !nextVis);
      // Keep retracted runway left-pad synced with updated anchor width so restore lands cleanly on target
      if (this._runwayState === 'retracted' && this._runwayFullW >= 40) {
        this._runwayLeftPad = Math.max(0, Math.round((nextWidth - this._runwayFullW) / 2));
        this.wrapEl.style.paddingLeft = `${this._runwayLeftPad}px`;
      }
    }
    if (this._runwayState === 'retracted' && this.trayEl) {
      this.trayEl.style.visibility = 'hidden';
      this.trayEl.style.pointerEvents = 'none';
      this.trayEl.style.opacity = '0';
    }
  }

  setRunwayRetracted(retracted, { reducedMotion = false, immediate = false } = {}) {
    const next = Boolean(retracted);
    const totalMs = this._runwayTravelMs + this._runwayDelayMs;
    if (next === this._runwayRetracted && !immediate && (this._runwayState === (next ? 'retracted' : 'expanded'))) {
      return;
    }
    this._runwayRetracted = next;

    if (!this.hostEl?.isConnected || !this.trayEl || !this.wrapEl) {
      this._runwayTMs = next ? 0 : totalMs;
      this._runwayState = next ? 'retracted' : 'expanded';
      return;
    }

    // Hide hover preview card cleanly whenever retracting
    if (next && this.previewEl) {
      this.previewEl.setAttribute('data-visible', '0');
    }

    // Capture true tray geometry before locking left edge for right-to-left retraction
    if (this._runwayState === 'expanded' || this._runwayFullW < 40) {
      const trayRect = this.trayEl.getBoundingClientRect();
      const wrapRect = this.wrapEl.getBoundingClientRect();
      const stableWrapW = this._anchorWidth >= 120 ? this._anchorWidth : Math.round(wrapRect.width);
      if (trayRect.width >= 40) {
        this._runwayFullW = Math.min(stableWrapW || Math.round(trayRect.width), Math.round(trayRect.width));
        this._runwayLeftPad =
          stableWrapW >= this._runwayFullW
            ? Math.max(0, Math.round((stableWrapW - this._runwayFullW) / 2))
            : Math.max(0, Math.round(trayRect.left - wrapRect.left));
      } else if (this._runwayFullW < 40) {
        this._runwayFullW = Math.max(200, Math.round((stableWrapW || 600) * 0.72));
        this._runwayLeftPad = Math.max(0, Math.round(((stableWrapW || 600) - this._runwayFullW) / 2));
      }
    }

    if (reducedMotion || immediate) {
      if (this._runwayRaf) {
        this.win.cancelAnimationFrame(this._runwayRaf);
        this._runwayRaf = 0;
      }
      this._runwayTMs = next ? 0 : totalMs;
      this._runwayState = next ? 'retracted' : 'expanded';
      this._applyRunwayFrame(this._runwayTMs, true);
      return;
    }

    this._runwayState = next ? 'retracting' : 'expanding';
    this._runwayOriginTs = this.win.performance?.now?.() ?? Date.now();
    this._runwayOriginTMs = this._runwayTMs;
    this._applyRunwayFrame(this._runwayTMs, false);
    if (!this._runwayRaf) {
      this._runwayRaf = this.win.requestAnimationFrame(() => this._stepRunway());
    }
  }

  _stepRunway() {
    this._runwayRaf = 0;
    if (!this.trayEl || !this.wrapEl) return;
    const totalMs = this._runwayTravelMs + this._runwayDelayMs;
    const now = this.win.performance?.now?.() ?? Date.now();
    const elapsed = Math.max(0, now - (this._runwayOriginTs || now));

    if (this._runwayRetracted) {
      this._runwayTMs = Math.max(0, this._runwayOriginTMs - elapsed);
    } else {
      this._runwayTMs = Math.min(totalMs, this._runwayOriginTMs + elapsed);
    }

    const done = this._runwayRetracted ? this._runwayTMs <= 0 : this._runwayTMs >= totalMs;
    if (done) {
      this._runwayState = this._runwayRetracted ? 'retracted' : 'expanded';
    }
    this._applyRunwayFrame(this._runwayTMs, done);

    if (!done) {
      this._runwayRaf = this.win.requestAnimationFrame(() => this._stepRunway());
    }
  }

  _applyRunwayFrame(tMs, settled = false) {
    if (!this.trayEl || !this.wrapEl) return;
    const frame = computeBottomRunwayFrame({
      tMs,
      travelMs: this._runwayTravelMs,
      delayMs: this._runwayDelayMs,
      fullWidthPx: this._runwayFullW || 600,
    });
    this._lastRunwayFrame = frame;

    if (settled && !this._runwayRetracted) {
      // Restore 100% native centering & styles when fully re-emerged
      this.wrapEl.style.removeProperty('align-items');
      this.wrapEl.style.removeProperty('padding-left');
      this.trayEl.style.removeProperty('width');
      this.trayEl.style.removeProperty('min-width');
      this.trayEl.style.removeProperty('max-width');
      this.trayEl.style.removeProperty('padding-left');
      this.trayEl.style.removeProperty('padding-right');
      this.trayEl.style.removeProperty('overflow');
      this.trayEl.style.removeProperty('opacity');
      this.trayEl.style.removeProperty('visibility');
      this.trayEl.style.removeProperty('pointer-events');
      this.trayEl.style.removeProperty('border-width');
      this.trayEl.style.removeProperty('transition');
      this.trayEl.setAttribute('data-runway-state', 'expanded');
      if (this.scrollEl) {
        this.scrollEl.style.removeProperty('transform');
        this.scrollEl.style.removeProperty('opacity');
        this.scrollEl.style.removeProperty('flex-shrink');
      }
      if (this.modeBtnEl) {
        this.modeBtnEl.style.removeProperty('transform');
        this.modeBtnEl.style.removeProperty('opacity');
        this.modeBtnEl.style.removeProperty('flex-shrink');
      }
      this._measureSlots();
      if (!this.isDragging) this._snapToActiveSlot();
      return;
    }

    // Lock tray left edge so contraction & expansion move strictly right-to-left / left-to-right!
    this.wrapEl.style.alignItems = 'flex-start';
    this.wrapEl.style.paddingLeft = `${this._runwayLeftPad}px`;

    this.trayEl.setAttribute('data-runway-state', this._runwayState);
    this.trayEl.style.transition = 'none';
    this.trayEl.style.overflow = 'hidden';
    this.trayEl.style.minWidth = '0px';
    this.trayEl.style.maxWidth = 'none';

    if (settled && this._runwayRetracted) {
      this.trayEl.style.width = '0px';
      this.trayEl.style.paddingLeft = '0px';
      this.trayEl.style.paddingRight = '0px';
      this.trayEl.style.borderWidth = '0px';
      this.trayEl.style.opacity = '0';
      this.trayEl.style.visibility = 'hidden';
      this.trayEl.style.pointerEvents = 'none';
      return;
    }

    const padX = Math.min(4, frame.glassWidthPx * 0.25);
    this.trayEl.style.visibility = 'visible';
    this.trayEl.style.pointerEvents = 'none';
    this.trayEl.style.width = `${frame.glassWidthPx.toFixed(1)}px`;
    this.trayEl.style.paddingLeft = `${padX.toFixed(1)}px`;
    this.trayEl.style.paddingRight = `${padX.toFixed(1)}px`;
    this.trayEl.style.borderWidth = frame.glassWidthPx > 4 ? '1px' : '0px';
    this.trayEl.style.opacity = frame.trayOpacity.toFixed(3);

    const itemTf = `translate3d(${frame.itemsTranslateXPx.toFixed(1)}px, 0, 0)`;
    const itemOp = frame.itemsOpacity.toFixed(3);
    if (this.scrollEl) {
      this.scrollEl.style.flexShrink = '0';
      this.scrollEl.style.transform = itemTf;
      this.scrollEl.style.opacity = itemOp;
    }
    if (this.modeBtnEl) {
      this.modeBtnEl.style.flexShrink = '0';
      this.modeBtnEl.style.transform = itemTf;
      this.modeBtnEl.style.opacity = itemOp;
    }
  }

  getRunwayState() {
    const f = this._lastRunwayFrame || computeBottomRunwayFrame({
      tMs: this._runwayTMs,
      travelMs: this._runwayTravelMs,
      delayMs: this._runwayDelayMs,
      fullWidthPx: this._runwayFullW || 0,
    });
    return {
      retracted: this._runwayRetracted,
      state: this._runwayState,
      tMs: Math.round(f.tMs),
      totalMs: f.totalMs,
      glassProgress: Number(f.glassProgress.toFixed(3)),
      itemsProgress: Number(f.itemsProgress.toFixed(3)),
      glassWidthPx: Number(f.glassWidthPx.toFixed(1)),
      fullWidthPx: this._runwayFullW,
    };
  }

  applyAdaptiveLayout(layout) {
    if (!this.wrapEl || !layout) return;
    const key = `${layout.barMaxWidth}:${layout.capsuleWidth}:${layout.capsuleHeight}:${layout.capsuleGap}:${layout.fontSize}:${layout.compact ? 1 : 0}:${layout.hideTimeBadges ? 1 : 0}:${layout.hideModeLabel ? 1 : 0}:${layout.isOverflowing ? 1 : 0}`;
    if (this._lastAdaptiveKey === key) return;
    this._lastAdaptiveKey = key;

    this._effectiveCapWidth = layout.capsuleWidth;
    this._effectiveCapGap = layout.capsuleGap;
    const w = this.wrapEl;
    w.style.setProperty('--sw-bar-max-w', `${layout.barMaxWidth}px`);
    w.style.setProperty('--sw-cap-w', `${layout.capsuleWidth}px`);
    w.style.setProperty('--sw-cap-h', `${layout.capsuleHeight}px`);
    w.style.setProperty('--sw-gap', `${layout.capsuleGap}px`);
    w.style.setProperty('--sw-font-size', `${layout.fontSize}px`);
    w.setAttribute('data-compact', layout.compact ? '1' : '0');
    w.setAttribute('data-hide-time', layout.hideTimeBadges ? '1' : '0');
    w.setAttribute('data-hide-mode-label', layout.hideModeLabel ? '1' : '0');
    this.scrollEl?.setAttribute('data-overflow', layout.isOverflowing ? '1' : '0');

    this.win.requestAnimationFrame(() => {
      this._measureSlots();
      if (!this.isDragging) this._snapToActiveSlot();
    });
  }

  applyConfig(cfg, theme = 'dark') {
    this.config = cfg;
    this.theme = theme;
    if (!this.wrapEl) return;

    const sw = cfg.sessionSwitcher || {};
    const cfgKey = `${theme}|${sw.reorderMode ? 1 : 0}|${sw.capsuleWidth ?? 148}|${sw.capsuleHeight ?? 32}|${sw.capsuleGap ?? 8}|${sw.capsuleOpacity ?? 36}|${sw.backdropBlur ?? 24}|${sw.refractionStrength ?? 58}|${cfg.material?.saturation ?? 150}|${cfg.refraction?.dynamicRefraction ?? true}|${sw.animationSpeed ?? 105}|${this._effectiveCapWidth ? 1 : 0}`;
    if (this._lastAppliedCfgKey === cfgKey) return;
    this._lastAppliedCfgKey = cfgKey;
    this.reorderMode = this.allowReorder && Boolean(sw.reorderMode);
    if (this.modeBtnEl) {
      this.modeBtnEl.setAttribute('data-on', this.reorderMode ? '1' : '0');
    }
    if (this.modeLabelEl) {
      this.modeLabelEl.textContent = this.reorderMode ? '完成排序' : '排序';
    }
    this.trayEl?.setAttribute('data-reorder-mode', this.reorderMode ? '1' : '0');

    const isLight = theme === 'light';
    const w = this.wrapEl;
    w.setAttribute('data-theme', theme);
    if (!this._effectiveCapWidth) {
      w.style.setProperty('--sw-cap-w', `${sw.capsuleWidth ?? 148}px`);
      w.style.setProperty('--sw-cap-h', `${sw.capsuleHeight ?? 32}px`);
      w.style.setProperty('--sw-gap', `${sw.capsuleGap ?? 8}px`);
    }

    const op = clamp((sw.capsuleOpacity ?? 36) / 100, 0.05, 0.9);
    const blur = clamp(sw.backdropBlur ?? 24, 0, 50);
    const refract = clamp(sw.refractionStrength ?? 58, 0, 100);
    const sat = clamp((cfg.material?.saturation ?? 150) / 100, 0.6, 2);

    const trayAlpha = (0.14 + op * 0.56).toFixed(3);
    const lensTopAlpha = isLight ? (0.52 + op * 0.44).toFixed(3) : (0.12 + op * 0.28).toFixed(3);
    const lensBotAlpha = isLight ? (0.36 + op * 0.42).toFixed(3) : (0.04 + op * 0.16).toFixed(3);

    w.style.setProperty(
      '--sw-tray-bg',
      isLight
        ? `rgba(255, 255, 255, ${trayAlpha})`
        : `rgba(20, 22, 27, ${trayAlpha})`,
    );
    w.style.setProperty(
      '--sw-lens-bg',
      isLight
        ? `linear-gradient(180deg, rgba(255, 255, 255, ${lensTopAlpha}) 0%, rgba(238, 241, 246, ${lensBotAlpha}) 100%)`
        : `linear-gradient(180deg, rgba(255, 255, 255, ${lensTopAlpha}) 0%, rgba(255, 255, 255, ${lensBotAlpha}) 100%)`,
    );
    w.style.setProperty('--sw-tray-filter', `blur(${blur}px) saturate(${sat.toFixed(2)})`);
    this._baseRefractScale = refract * 0.28;
    const useSvg = refract > 5 && (cfg.refraction?.dynamicRefraction ?? true);
    w.style.setProperty(
      '--sw-lens-filter',
      useSvg
        ? `url(#${this.filterId}) blur(${Math.max(4, Math.round(blur * 0.72))}px) saturate(${Math.min(2, sat + 0.1).toFixed(2)})`
        : `blur(${Math.max(4, Math.round(blur * 0.72))}px) saturate(${sat.toFixed(2)})`,
    );
    this._setDispScale(this._baseRefractScale, true);

    const fastMs = Math.round(150 / clamp((sw.animationSpeed ?? 105) / 100, 0.4, 2.2));
    w.style.setProperty('--sw-anim-fast', `${fastMs}ms`);
  }

  _setDispScale(scale, force = false) {
    if (!this.dispEl) return;
    const q = Math.round(scale);
    const now = performance.now();
    if (!force && (Math.abs(q - this._lastDynDisp) < 2 || now - this._lastDispTs < 48)) return;
    this._lastDynDisp = q;
    this._lastDispTs = now;
    this.dispEl.setAttribute('scale', String(q));
  }

  setSessions(sessions = []) {
    const sig = sessions.map((s) => `${s.id}:${s.isSelected ? 1 : 0}:${s.isFavorite ? 1 : 0}:${s.isRunning ? 1 : 0}:${s.title}:${s.timeLabel}`).join('|');
    if (sig === this._lastSessionSig && this.pillEls.length === sessions.length) return;
    this._lastSessionSig = sig;
    this.sessions = sessions;
    this._renderPills();
  }

  _renderPills() {
    if (!this.scrollEl) return;
    const prevScroll = this.scrollEl.scrollLeft;

    // Remove previous pill & divider nodes while keeping bridgeEl & lensEl intact
    for (const child of Array.from(this.scrollEl.children)) {
      if (child !== this.bridgeEl && child !== this.lensEl) {
        child.remove();
      }
    }
    this.pillEls = [];

    let favDividerInserted = false;
    const hasFavorites = this.position === 'bottom' && this.sessions.some((s) => s.isFavorite);
    const hasNonFav = this.position === 'bottom' && this.sessions.some((s) => !s.isFavorite);

    let activeEl = null;
    this.sessions.forEach((session, idx) => {
      if (hasFavorites && hasNonFav && !favDividerInserted && !session.isFavorite && idx > 0) {
        favDividerInserted = true;
        this.scrollEl.appendChild(el(this.doc, 'div', { className: 'sw-divider', 'aria-hidden': 'true' }));
      }

      const pill = el(
        this.doc,
        'button',
        {
          type: 'button',
          className: 'sw-pill',
          'data-session-id': session.id,
          'data-active': session.isSelected ? '1' : '0',
          'data-running': session.isRunning ? '1' : '0',
          'data-favorite': session.isFavorite ? '1' : '0',
          'data-index': String(idx),
        },
        [
          session.isFavorite
            ? el(this.doc, 'span', { className: 'sw-star' }, [makeStarIcon(this.doc, true)])
            : el(this.doc, 'span', { className: 'sw-dot' }),
          el(this.doc, 'span', { className: 'sw-label', text: session.title }),
          session.timeLabel ? el(this.doc, 'span', { className: 'sw-time', text: session.timeLabel }) : null,
        ],
      );

      pill.addEventListener('pointerenter', () => {
        if (!this.isDragging) {
          this.hoverId = session.id;
          this._showPreviewFor(session, pill, false);
        }
      });
      pill.addEventListener('pointerleave', () => {
        if (!this.isDragging && this.hoverId === session.id) {
          this.hoverId = null;
          this._scheduleHidePreview();
        }
      });
      pill.addEventListener('pointerdown', (e) => this._onPillPointerDown(e, session, idx, pill));

      if (session.isSelected) {
        this.activeId = session.id;
        activeEl = pill;
      }

      this.scrollEl.appendChild(pill);
      this.pillEls.push({ session, pillEl: pill, index: idx });
    });

    this.scrollEl.scrollLeft = prevScroll;

    // Measure slot layout cleanly and glide active Liquid Glass lens to active session
    this.win.requestAnimationFrame(() => {
      this._measureSlots();
      const slot = this.pillSlots.find((s) => s.id === this.activeId) || this.pillSlots[0];
      if (slot && !this.isDragging) {
        if (this._lx === 0 && this._lw === 148) {
          this._lx = slot.left;
          this._lw = slot.width;
        }
        this._targetX = slot.left;
        this._targetY = 0;
        this._targetW = slot.width;
        this.lensEl.style.opacity = '1';
        this._kick();

        // Keep active session scrolled into view cleanly on initial load/switch
        if (activeEl && this.scrollEl.scrollWidth > this.scrollEl.clientWidth) {
          const sl = this.scrollEl.scrollLeft;
          const cw = this.scrollEl.clientWidth;
          if (slot.left < sl + 12 || slot.left + slot.width > sl + cw - 12) {
            this.scrollEl.scrollTo({
              left: Math.max(0, slot.centerX - cw * 0.5),
              behavior: 'smooth',
            });
          }
        }
      } else if (!slot) {
        this.lensEl.style.opacity = '0';
      }
    });
  }

  _measureSlots() {
    this.pillSlots = this.pillEls.map(({ session, pillEl, index }) => ({
      id: session.id,
      session,
      pillEl,
      index,
      left: pillEl.offsetLeft,
      width: pillEl.offsetWidth,
      centerX: pillEl.offsetLeft + pillEl.offsetWidth * 0.5,
    }));
  }

  _showPreviewFor(session, pillEl, isDragTarget = false) {
    if (!this.previewEl || !session || !pillEl) return;
    if (this._hidePreviewTimer) {
      this.win.clearTimeout(this._hidePreviewTimer);
      this._hidePreviewTimer = 0;
    }

    const wrapRect = this.wrapEl.getBoundingClientRect();
    const pillRect = pillEl.getBoundingClientRect();
    const relCenter = clamp(pillRect.left + pillRect.width * 0.5 - wrapRect.left, 90, Math.max(90, wrapRect.width - 90));
    this.previewEl.style.left = `${Math.round(relCenter)}px`;

    this.previewEl.textContent = '';
    const favBtn = el(
      this.doc,
      'button',
      {
        type: 'button',
        className: 'sw-pv-fav',
        title: session.isFavorite ? '取消收藏会话' : '收藏到底部任务栏',
        onClick: (e) => {
          e.stopPropagation();
          this.onToggleFavorite?.(session.id);
        },
      },
      [makeStarIcon(this.doc, session.isFavorite)],
    );

    const statusBadge = isDragTarget
      ? '松开切换至此会话'
      : session.isSelected
        ? '当前激活'
        : session.isFavorite
          ? '收藏会话'
          : session.groupLabel || '最近会话';

    this.previewEl.append(
      el(this.doc, 'div', { className: 'sw-pv-head' }, [
        el(this.doc, 'div', { className: 'sw-pv-title', text: session.title }),
        favBtn,
      ]),
      el(this.doc, 'div', { className: 'sw-pv-meta' }, [
        el(this.doc, 'span', { text: statusBadge }),
        el(this.doc, 'span', { text: session.timeLabel || '' }),
      ]),
    );
    if (session.snippet) {
      this.previewEl.appendChild(el(this.doc, 'div', { className: 'sw-pv-snippet', text: session.snippet }));
    }
    this.previewEl.setAttribute('data-visible', '1');
  }

  _scheduleHidePreview() {
    if (this._hidePreviewTimer) this.win.clearTimeout(this._hidePreviewTimer);
    this._hidePreviewTimer = this.win.setTimeout(() => {
      if (!this.isDragging && !this.hoverId) {
        this.previewEl?.setAttribute('data-visible', '0');
      }
    }, 140);
  }

  _onPillPointerDown(e, session, idx, pillEl) {
    if (e.button !== 0 || this.pillSlots.length === 0) return;
    this._measureSlots();

    this.isDragging = true;
    this.dragActivated = false;
    this._pointerId = e.pointerId;
    this._startClientX = e.clientX;
    this._startClientY = e.clientY;
    this._lastClientX = e.clientX;
    this._lastClientY = e.clientY;
    this._lastPtrTs = performance.now();
    this._dragStartScroll = this.scrollEl.scrollLeft;

    const slot = this.pillSlots[idx] || this.pillSlots[0];
    this._dragStartLensX = slot.left;
    this.targetId = session.id;
    this.reorderSourceIdx = idx;
    this.reorderHoverIdx = idx;
    this._isAltReorder = this.reorderMode || Boolean(e.altKey);

    this.win.addEventListener('pointermove', this._onWinMove, { passive: true });
    this.win.addEventListener('pointerup', this._onWinUp, { passive: true });
    this.win.addEventListener('pointercancel', this._onWinUp, { passive: true });
  }

  _onWinMove(e) {
    if (!this.isDragging || (this._pointerId !== null && e.pointerId !== this._pointerId)) return;
    const dx = e.clientX - this._startClientX;
    const dy = e.clientY - this._startClientY;

    if (!this.dragActivated) {
      if (Math.hypot(dx, dy) < 5) return;
      this.dragActivated = true;
      this.lensEl.setAttribute('data-dragging', '1');
      if (this._isAltReorder) {
        this.pillEls[this.reorderSourceIdx]?.pillEl?.setAttribute('data-reordering', '1');
      }
    }

    const now = performance.now();
    const dt = Math.max(0.006, (now - this._lastPtrTs) / 1000);
    const vx = (e.clientX - this._lastClientX) / dt;
    const vy = (e.clientY - this._lastClientY) / dt;
    this._lastClientX = e.clientX;
    this._lastClientY = e.clientY;
    this._lastPtrTs = now;

    const sw = this.config?.sessionSwitcher || {};
    const stretchScale = (sw.stretchIntensity ?? 115) / 100;
    const magScale = clamp((sw.magneticStrength ?? 115) / 100, 0, 2);

    // Compute lens target position in scroll space with soft vertical freedom
    const scrollDelta = this.scrollEl.scrollLeft - this._dragStartScroll;
    const rawCenterX =
      this._dragStartLensX +
      (this.pillSlots[this.reorderSourceIdx]?.width || 148) * 0.5 +
      dx +
      scrollDelta;

    const maxCenter = Math.max(40, this.scrollEl.scrollWidth - 40);
    const clampedCenterX = clamp(rawCenterX, 24, maxCenter);

    // Find closest target pill slot (2D-aware smart detection)
    let bestSlot = this.pillSlots[0];
    let bestDist = Infinity;
    for (const slot of this.pillSlots) {
      const dist = Math.abs(slot.centerX - clampedCenterX);
      if (dist < bestDist) {
        bestDist = dist;
        bestSlot = slot;
      }
    }

    // Reorder mode vs Liquid Drag-to-Switch mode
    if (this._isAltReorder && this.allowReorder && bestSlot) {
      const targetIdx = bestSlot.index;
      if (targetIdx !== this.reorderHoverIdx) {
        this.reorderHoverIdx = targetIdx;
        this._previewReorderShift();
      }
    }

    // Magnetic Attraction: blend gently toward nearest capsule center proportionally to proximity
    const magPull = bestSlot ? clamp(1 - bestDist / Math.max(60, bestSlot.width * 1.15), 0, 1) * 0.34 * magScale : 0;
    const attractedCenter = bestSlot ? clampedCenterX + (bestSlot.centerX - clampedCenterX) * magPull : clampedCenterX;
    const wTarget = bestSlot ? bestSlot.width : (sw.capsuleWidth ?? 148);

    this._targetX = attractedCenter - wTarget * 0.5;
    this._targetY = Math.tanh(dy / 36) * 9;
    this._targetW = wTarget;

    // Velocity feeds stretch deformation + directional edge highlight
    this._svx += (vx * stretchScale - this._svx) * 0.38;
    this._svy += (vy * stretchScale - this._svy) * 0.38;
    if (Math.hypot(vx, vy) > 28) {
      this._lightAngle = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
    }

    const scrollRect = this.scrollEl.getBoundingClientRect();
    this._spotX = clamp(((e.clientX - scrollRect.left) / Math.max(1, scrollRect.width)) * 100, 5, 95);
    this._spotY = clamp(((e.clientY - scrollRect.top) / Math.max(1, scrollRect.height)) * 100, 10, 90);
    this._spotAlpha = 0.28;

    // Highlight selected target capsule & update adjacent proximity fusion
    if (bestSlot && bestSlot.id !== this.targetId) {
      this.targetId = bestSlot.id;
    }
    for (const s of this.pillSlots) {
      const isTarget = bestSlot && s.id === bestSlot.id;
      s.pillEl.setAttribute('data-target', isTarget ? '1' : '0');
      if (!this._isAltReorder) {
        const d = Math.abs(s.centerX - attractedCenter);
        const prox = clamp(1 - d / Math.max(80, s.width * 1.25), 0, 1);
        const pull = prox > 0.05 ? Math.sign(attractedCenter - s.centerX) * prox * 2.5 : 0;
        const sc = 1 + prox * 0.04;
        s.pillEl.style.transform = prox > 0.04 ? `translate3d(${pull.toFixed(1)}px, 0, 0) scale(${sc.toFixed(3)})` : '';
      }
    }

    if (bestSlot) {
      this._showPreviewFor(bestSlot.session, bestSlot.pillEl, !this._isAltReorder);
    }

    // Boost scoped refraction filter slightly during active motion
    this._setDispScale(this._baseRefractScale + clamp(Math.hypot(vx, vy) / 1400, 0, 1) * 18);
    this._kick();
  }

  _previewReorderShift() {
    const src = this.reorderSourceIdx;
    const dst = this.reorderHoverIdx;
    const step =
      (this._effectiveCapWidth || this.config?.sessionSwitcher?.capsuleWidth || 148) +
      (this._effectiveCapGap || this.config?.sessionSwitcher?.capsuleGap || 8);
    for (const item of this.pillEls) {
      let shift = 0;
      if (item.index === src) {
        item.pillEl.style.transform = '';
        continue;
      } else if (src < dst && item.index > src && item.index <= dst) {
        shift = -step;
      } else if (dst < src && item.index >= dst && item.index < src) {
        shift = step;
      }
      item.pillEl.style.transform = shift ? `translate3d(${shift}px, 0, 0)` : '';
    }
  }

  _onWinUp() {
    if (!this.isDragging) return;
    const wasDragged = this.dragActivated;
    const wasAltReorder = this._isAltReorder;

    this.isDragging = false;
    this.dragActivated = false;
    this._pointerId = null;

    this.win.removeEventListener('pointermove', this._onWinMove);
    this.win.removeEventListener('pointerup', this._onWinUp);
    this.win.removeEventListener('pointercancel', this._onWinUp);

    this.lensEl.removeAttribute('data-dragging');
    for (const s of this.pillSlots) {
      s.pillEl.removeAttribute('data-target');
      s.pillEl.removeAttribute('data-reordering');
      s.pillEl.style.transform = '';
    }

    const sw = this.config?.sessionSwitcher || {};

    if (!wasDragged) {
      // Short click -> immediate lens glide + native switch to clicked pill!
      const clickedId = this.targetId;
      const clickedSlot = this.pillSlots.find((s) => s.id === clickedId);
      if (clickedId && (clickedId !== this.activeId || !clickedSlot?.session?.isSelected)) {
        this.activeId = clickedId;
        this.onSwitch?.(clickedId);
      }
      this._snapToActiveSlot();
      this._scheduleHidePreview();
      return;
    }

    if (wasAltReorder && this.allowReorder) {
      const src = this.reorderSourceIdx;
      const dst = this.reorderHoverIdx;
      if (src >= 0 && dst >= 0 && src !== dst) {
        const ordered = this.sessions.map((s) => s.id);
        const [moved] = ordered.splice(src, 1);
        ordered.splice(dst, 0, moved);
        this.onReorder?.(ordered);
      }
      this._snapToActiveSlot();
      this._scheduleHidePreview();
      return;
    }

    // Drag-to-Switch Release: inject cursor inertia to carry liquid glide & resolve target pill
    const inertia = (sw.inertiaIntensity ?? 105) / 100;
    const projectedCenter =
      this._lx + this._lw * 0.5 + clamp(this._svx * 0.055 * inertia, -90, 90);
    this._vx += this._svx * 0.18 * inertia;
    this._vy += this._svy * 0.14 * inertia;

    let winner = this.pillSlots.find((s) => s.id === this.targetId) || this.pillSlots[0];
    let bestD = Infinity;
    for (const s of this.pillSlots) {
      const d = Math.abs(s.centerX - projectedCenter);
      if (d < bestD) {
        bestD = d;
        winner = s;
      }
    }

    if (winner) {
      this._targetX = winner.left;
      this._targetY = 0;
      this._targetW = winner.width;
      if (winner.id !== this.activeId || !winner.session?.isSelected) {
        this.activeId = winner.id;
        this.onSwitch?.(winner.id);
      }
    } else {
      this._snapToActiveSlot();
    }

    this._spotAlpha = 0.14;
    this._lightAngle = 135;
    this._setDispScale(this._baseRefractScale, true);
    this._scheduleHidePreview();
    this._kick();
  }

  _snapToActiveSlot() {
    const slot = this.pillSlots.find((s) => s.id === this.activeId) || this.pillSlots[0];
    if (!slot) return;
    this._targetX = slot.left;
    this._targetY = 0;
    this._targetW = slot.width;
    this._spotAlpha = 0.14;
    this._lightAngle = 135;
    this._kick();
  }

  _kick() {
    if (!this.lensEl || !this.hostEl?.isConnected) return;
    if (!this._raf) {
      this._lastFrameTs = performance.now();
      this._raf = this.win.requestAnimationFrame(this._tick);
    }
  }

  _tick(now) {
    this._raf = 0;
    if (!this.lensEl || !this.hostEl?.isConnected) return;
    const dt = clamp((now - (this._lastFrameTs || now)) / 1000, 0.004, 0.032);
    this._lastFrameTs = now;

    const sw = this.config?.sessionSwitcher || {};
    const reboundScale = clamp((sw.reboundSpeed ?? 115) / 100, 0.4, 2.2);
    const stiffness = 285 * reboundScale;
    const damping = 20 * Math.sqrt(reboundScale);

    // 2x substep spring physics for x, y, width (butter smooth 60/120fps)
    const subDt = dt * 0.5;
    for (let s = 0; s < 2; s++) {
      const ix = stepSpring(this._lx, this._vx, this._targetX, stiffness, damping, subDt);
      const iy = stepSpring(this._ly, this._vy, this._targetY, stiffness * 1.1, damping, subDt);
      const iw = stepSpring(this._lw, this._vw, this._targetW, stiffness * 1.15, damping * 1.1, subDt);
      this._lx = ix.value;
      this._ly = iy.value;
      this._lw = iw.value;
      this._vx = ix.velocity;
      this._vy = iy.velocity;
      this._vw = iw.velocity;
    }

    // Decay velocity stretch back to rest smoothly
    const decay = Math.exp(-(this.isDragging ? 11 : 16) * dt);
    this._svx *= decay;
    this._svy *= decay;

    const stretchMult = (sw.stretchIntensity ?? 115) / 100;
    const stretched = buildLiquidStretchTransform({
      tx: this._lx,
      ty: this._ly,
      vx: this._svx + this._vx * 0.55,
      vy: this._svy + this._vy * 0.55,
      maxStretch: 0.24 * stretchMult,
      stretchGain: 0.00024,
    });

    this.lensEl.style.width = `${Math.max(44, this._lw).toFixed(1)}px`;
    this.lensEl.style.transform = stretched.transform === 'none'
      ? `translate3d(${this._lx.toFixed(2)}px, ${this._ly.toFixed(2)}px, 0)`
      : stretched.transform;
    this.lensEl.style.setProperty('--sw-light-angle', `${this._lightAngle.toFixed(1)}deg`);
    this.lensEl.style.setProperty('--sw-spot-x', `${this._spotX.toFixed(1)}%`);
    this.lensEl.style.setProperty('--sw-spot-y', `${this._spotY.toFixed(1)}%`);
    this.lensEl.style.setProperty('--sw-spot-alpha', this._spotAlpha.toFixed(2));

    // Update Liquid Fusion Bridge toward nearest non-overlapping neighbor when moving!
    this._updateLiquidBridge();

    const settled =
      !this.isDragging &&
      Math.abs(this._lx - this._targetX) < 0.08 &&
      Math.abs(this._ly - this._targetY) < 0.08 &&
      Math.abs(this._lw - this._targetW) < 0.2 &&
      Math.abs(this._vx) < 1 &&
      Math.abs(this._vy) < 1 &&
      Math.abs(this._svx) < 6;

    if (!settled) {
      this._raf = this.win.requestAnimationFrame(this._tick);
    } else {
      this._lx = this._targetX;
      this._ly = this._targetY;
      this._lw = this._targetW;
      this._vx = 0;
      this._vy = 0;
      this._vw = 0;
      this._svx = 0;
      this._svy = 0;
      this.lensEl.style.width = `${Math.max(44, this._lw).toFixed(1)}px`;
      this.lensEl.style.transform = `translate3d(${this._lx.toFixed(2)}px, 0px, 0)`;
      this.bridgeEl.style.opacity = '0';
      this._setDispScale(this._baseRefractScale, true);
    }
  }

  _updateLiquidBridge() {
    if (!this.bridgeEl || this.pillSlots.length < 2) return;
    const lensCenter = this._lx + this._lw * 0.5;
    let closest = null;
    let minDist = Infinity;
    for (const s of this.pillSlots) {
      const d = Math.abs(s.centerX - lensCenter);
      if (d > 8 && d < minDist) {
        minDist = d;
        closest = s;
      }
    }
    const motion = Math.hypot(this._vx + this._svx * 0.2, this._vy);
    if (!closest || minDist > this._lw * 1.1 || (!this.isDragging && motion < 18)) {
      this.bridgeEl.style.opacity = '0';
      return;
    }

    const prox = clamp(1 - minDist / (this._lw * 1.05), 0, 1);
    const startX = Math.min(lensCenter, closest.centerX);
    const spanW = Math.max(18, Math.abs(lensCenter - closest.centerX));
    this.bridgeEl.style.width = `${spanW.toFixed(1)}px`;
    this.bridgeEl.style.transform = `translate3d(${startX.toFixed(1)}px, ${(this._ly * 0.45).toFixed(1)}px, 0) scaleY(${(0.72 + prox * 0.24).toFixed(2)})`;
    this.bridgeEl.style.opacity = (prox * (this.isDragging ? 0.78 : 0.46)).toFixed(2);
  }

  destroy() {
    this._abort.abort();
    if (this._hidePreviewTimer) this.win.clearTimeout(this._hidePreviewTimer);
    this.win.removeEventListener('pointermove', this._onWinMove);
    this.win.removeEventListener('pointerup', this._onWinUp);
    this.win.removeEventListener('pointercancel', this._onWinUp);
    if (this._raf) {
      this.win.cancelAnimationFrame(this._raf);
      this._raf = 0;
    }
    if (this._runwayRaf) {
      this.win.cancelAnimationFrame(this._runwayRaf);
      this._runwayRaf = 0;
    }
    if (this.hostEl && this.hostEl.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
    }
    this.hostEl = null;
    this.shadow = null;
    this.wrapEl = null;
    this.trayEl = null;
    this.scrollEl = null;
    this.lensEl = null;
    this.bridgeEl = null;
    this.modeBtnEl = null;
    this.modeLabelEl = null;
    this.previewEl = null;
    this._appliedAnchor = null;
    this._runwayState = this._runwayRetracted ? 'retracted' : 'expanded';
    this._runwayTMs = this._runwayRetracted ? 0 : this._runwayTravelMs + this._runwayDelayMs;
  }
}

class SessionSwitcherController {
  constructor({
    win = window,
    doc = document,
    anchorEl = null,
    onSwitch,
    onToggleFavorite,
    onReorder,
    onToggleReorderMode,
  } = {}) {
    this.win = win;
    this.doc = doc;
    this.anchorEl = anchorEl;
    this.onSwitch = onSwitch;
    this.onToggleFavorite = onToggleFavorite;
    this.onReorder = onReorder;
    this.onToggleReorderMode = onToggleReorderMode;

    this.topBar = new LiquidCapsuleBar({
      doc,
      win,
      hostId: DOM_IDS.sessionTopHost,
      position: 'top',
      allowReorder: false,
      onSwitch,
      onToggleFavorite,
    });
    this.bottomBar = new LiquidCapsuleBar({
      doc,
      win,
      hostId: DOM_IDS.sessionBottomHost,
      position: 'bottom',
      allowReorder: true,
      onSwitch,
      onToggleFavorite,
      onReorder,
      onToggleReorderMode,
    });

    this.config = null;
    this.theme = 'dark';
    this._resizeObs = null;
    this._observedEls = new Set();
    this._lastStableBottom = null;
    this._lastStableComposerWidth = null;
    this._lastStableAnchor = null;
    this._repositionRaf = 0;
    this._syncBound = () => this._scheduleReposition();
    this._onTransitionEnd = (e) => {
      if (e?.propertyName === 'width' || e?.propertyName === 'flex-basis' || e?.propertyName === 'margin-left' || e?.propertyName === 'transform') {
        this._scheduleReposition();
      }
    };
  }

  _scheduleReposition() {
    if (this._repositionRaf) return;
    this._repositionRaf = this.win.requestAnimationFrame(() => {
      this._repositionRaf = 0;
      this.reposition();
    });
  }

  _isRectOnScreen(r, minW = 120, minH = 24) {
    if (!r) return false;
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 900;
    return r.width >= minW && r.height >= minH && r.right > 20 && r.left < vw - 20 && r.bottom > 20 && r.top < vh + 40;
  }

  _resolveChatColumnBounds(activeComposerEl = null) {
    const vh = this.win.innerHeight || 900;
    const vw = this.win.innerWidth || 1280;
    const colEl =
      this.anchorEl ||
      activeComposerEl?.closest?.('[data-testid="conversation-view"]') ||
      this.doc.querySelector('[data-testid="conversation-view"]') ||
      this.doc.querySelector('[data-testid="main-content-body"]') ||
      this.doc.querySelector('[data-testid="aux-pane-split"]');

    const colRect = colEl ? colEl.getBoundingClientRect() : null;
    const hasCol = this._isRectOnScreen(colRect, 120, 80);

    // Resolve bottom stably: prefer live visible dock enclosing active composer (above Antigravity footer),
    // preserve last stable bottom during transient chat switches!
    let bottom = this._lastStableBottom;
    const dockEl =
      activeComposerEl?.closest?.('[data-agy-lgc-dock="1"]') ||
      (this.anchorEl
        ? this.anchorEl.querySelector('[data-agy-lgc-dock="1"]')
        : this.doc.querySelector('[data-agy-lgc-dock="1"]'));
    if (dockEl && dockEl.isConnected) {
      const dr = dockEl.getBoundingClientRect();
      if (dr.width >= 120 && dr.height >= 24 && dr.bottom <= vh + 4 && dr.bottom >= vh - 96) {
        bottom = Math.max(8, Math.round(vh - dr.bottom + 6));
        this._lastStableBottom = bottom;
      }
    }
    if (bottom === null || !Number.isFinite(bottom)) {
      bottom = hasCol ? Math.max(8, Math.round(vh - colRect.bottom + 6)) : 10;
    }

    if (hasCol) {
      const hasTitleBreadcrumb = !this.anchorEl && Boolean(this.doc.querySelector('[data-testid="aux-pane-split"]'));
      const auxTop = this.doc.querySelector('[data-testid="aux-pane-split"]')?.getBoundingClientRect()?.top ?? 30;
      const topOffset = hasTitleBreadcrumb ? auxTop + 42 : Math.max(8, colRect.top + 8);
      return {
        valid: true,
        colLeft: colRect.left,
        colWidth: colRect.width,
        left: colRect.left + 12,
        width: Math.max(140, colRect.width - 24),
        top: topOffset,
        bottom,
      };
    }
    return {
      valid: false,
      colLeft: 258,
      colWidth: Math.max(200, vw - 270),
      left: 270,
      width: Math.max(200, vw - 290),
      top: 44,
      bottom,
    };
  }

  _measureActiveComposer() {
    const scope = this.anchorEl || this.doc;
    const nodes = scope.querySelectorAll ? Array.from(scope.querySelectorAll('[data-agy-lgc-composer="1"]')) : [];
    let best = null;
    let bestScore = -1;
    for (const comp of nodes) {
      if (!comp || !comp.isConnected) continue;
      const r = comp.getBoundingClientRect();
      if (!this._isRectOnScreen(r, 120, 28)) continue;
      const inConv = Boolean(comp.closest?.('[data-testid="conversation-view"]'));
      const score = r.width * r.height + (inConv ? 1e7 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = { el: comp, rect: r };
      }
    }
    return best;
  }

  reposition() {
    const activeComp = this._measureActiveComposer();
    const compRect = activeComp?.rect || null;
    const bounds = this._resolveChatColumnBounds(activeComp?.el || null);
    const sw = this.config?.sessionSwitcher || {};
    const active = this.config?.enabled !== false;
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 900;
    if (compRect) {
      this._lastStableComposerWidth = Math.round(compRect.width);
    }
    const maxCfgW = Number(this.config?.sizing?.maxWidth) || 900;
    const composerW = compRect
      ? Math.round(compRect.width)
      : Math.min(this._lastStableComposerWidth || maxCfgW, Math.max(240, bounds.width));
    const matchComposer = sw.adaptiveSizing !== false && sw.matchComposerWidth !== false;

    // Resolve horizontal anchor deterministically:
    // 1) Visible on-screen composer -> lock exact composer left & width.
    // 2) Composer transiently absent (chat switch) -> center composerW inside conversation column (NEVER jump to left edge!).
    // 3) Both transiently absent -> hold last stable anchor.
    let anchorLeft = bounds.left;
    let anchorWidth = bounds.width;
    let anchorBottom = bounds.bottom;
    let anchorTop = bounds.top;

    if (matchComposer && compRect) {
      anchorLeft = compRect.left;
      anchorWidth = compRect.width;
    } else if (matchComposer && bounds.valid) {
      anchorWidth = Math.min(composerW, bounds.width);
      anchorLeft = bounds.colLeft + (bounds.colWidth - anchorWidth) / 2;
    } else if (!bounds.valid && this._lastStableAnchor) {
      anchorLeft = this._lastStableAnchor.left;
      anchorWidth = this._lastStableAnchor.width;
      anchorBottom = this._lastStableAnchor.bottom;
      anchorTop = this._lastStableAnchor.top;
    }

    if (bounds.valid || compRect) {
      this._lastStableAnchor = { left: anchorLeft, width: anchorWidth, bottom: anchorBottom, top: anchorTop };
    }

    if (active && sw.topEnabled) {
      const topLayout = computeSwitcherAdaptiveLayout({
        containerWidth: bounds.width,
        viewportWidth: vw,
        composerWidth: composerW,
        itemCount: this.topBar.sessions.length || 1,
        hasModeButton: false,
        swConfig: sw,
      });
      this.topBar.applyAdaptiveLayout(topLayout);
    }

    if (active && sw.bottomEnabled) {
      const botLayout = computeSwitcherAdaptiveLayout({
        containerWidth: matchComposer ? anchorWidth + 32 : bounds.width,
        viewportWidth: vw,
        composerWidth: composerW,
        itemCount: this.bottomBar.sessions.length || 1,
        hasModeButton: true,
        swConfig: sw,
      });
      this.bottomBar.applyAdaptiveLayout(botLayout);
      const nextReserve = `${botLayout.reserveHeight}px`;
      const prevReserve = this.doc.documentElement?.style.getPropertyValue('--lgc-sw-reserve-h');
      if (prevReserve !== nextReserve) {
        this.doc.documentElement?.style.setProperty('--lgc-sw-reserve-h', nextReserve);
        // Re-measure on next frame after composer margin-bottom reflows to the new reserve height
        this._scheduleReposition();
      }
    }

    this.topBar.setAnchorRect({
      left: anchorLeft,
      width: anchorWidth,
      top: anchorTop,
      visible: active && Boolean(sw.topEnabled),
    });
    this.bottomBar.setAnchorRect({
      left: anchorLeft,
      width: anchorWidth,
      bottom: anchorBottom,
      visible: active && Boolean(sw.bottomEnabled),
    });
  }

  update(config, theme, { recent = [], bottom = [] } = {}) {
    this.config = config;
    this.theme = theme;
    const sw = config?.sessionSwitcher || {};
    const html = this.doc.documentElement;

    if (!config?.enabled) {
      this.destroy();
      return;
    }

    const setHtmlAttr = (k, v) => {
      if (html && html.getAttribute(k) !== v) html.setAttribute(k, v);
    };

    if (sw.topEnabled) {
      this.topBar.mount();
      this.topBar.applyConfig(config, theme);
      this.topBar.setSessions(recent);
      setHtmlAttr(DOM_IDS.attrSwitcherTop, '1');
    } else {
      this.topBar.destroy();
      setHtmlAttr(DOM_IDS.attrSwitcherTop, '0');
    }

    if (sw.bottomEnabled) {
      this.bottomBar.mount();
      this.bottomBar.applyConfig(config, theme);
      this.bottomBar.setSessions(bottom);
      setHtmlAttr(DOM_IDS.attrSwitcherBottom, '1');
    } else {
      this.bottomBar.destroy();
      setHtmlAttr(DOM_IDS.attrSwitcherBottom, '0');
      if (html && html.style.getPropertyValue('--lgc-sw-reserve-h') !== '0px') {
        html.style.setProperty('--lgc-sw-reserve-h', '0px');
      }
    }

    if (typeof this.win.ResizeObserver === 'function') {
      if (!this._resizeObs) {
        this._resizeObs = new this.win.ResizeObserver(this._syncBound);
        this.win.addEventListener('resize', this._syncBound, { passive: true });
        this.doc.addEventListener('transitionend', this._onTransitionEnd, { passive: true });
      }
      const wanted = new Set(
        [
          this.anchorEl,
          this.doc.querySelector('[data-testid="conversation-view"]'),
          this.doc.querySelector('[data-testid="aux-pane-split"]'),
          this.doc.querySelector('[data-testid="main-content-body"]'),
          this.doc.querySelector('[data-testid="sidebar"]'),
          this.doc.querySelector('[data-agy-lgc-sidebar="1"]'),
          this.doc.querySelector('[data-agy-lgc-dock="1"]'),
          this.anchorEl
            ? this.anchorEl.querySelector('[data-agy-lgc-composer="1"]')
            : this.doc.querySelector('[data-agy-lgc-composer="1"]'),
        ].filter((el) => el && el.isConnected),
      );
      for (const oldEl of Array.from(this._observedEls)) {
        if (!oldEl.isConnected || !wanted.has(oldEl)) {
          try {
            this._resizeObs.unobserve(oldEl);
          } catch {
            /* ignore */
          }
          this._observedEls.delete(oldEl);
        }
      }
      for (const el of wanted) {
        if (!this._observedEls.has(el)) {
          this._resizeObs.observe(el);
          this._observedEls.add(el);
        }
      }
    }

    this.reposition();
  }

  setBottomRetracted(retracted, opts = {}) {
    this._bottomRetracted = Boolean(retracted);
    this.bottomBar.setRunwayRetracted(this._bottomRetracted, opts);
  }

  getBottomRunwayState() {
    return this.bottomBar.getRunwayState();
  }

  destroy() {
    if (this._repositionRaf) {
      this.win.cancelAnimationFrame(this._repositionRaf);
      this._repositionRaf = 0;
    }
    if (this._resizeObs) {
      this._resizeObs.disconnect();
      this._resizeObs = null;
    }
    this._observedEls.clear();
    this._lastStableAnchor = null;
    this._lastStableBottom = null;
    this._lastStableComposerWidth = null;
    this.win.removeEventListener('resize', this._syncBound);
    this.doc.removeEventListener('transitionend', this._onTransitionEnd);
    this.topBar.destroy();
    this.bottomBar.destroy();
    const html = this.doc?.documentElement;
    if (html) {
      html.removeAttribute(DOM_IDS.attrSwitcherTop);
      html.removeAttribute(DOM_IDS.attrSwitcherBottom);
      html.style.removeProperty('--lgc-sw-reserve-h');
    }
  }
}

// --- module: src/ui/collapsible-toolbar.mjs ---
const CTB_STORAGE_KEY = 'agy_lgc_ctb_expanded_v1';
const CTB_RUNWAY_PAD_LEFT = 10;
const CTB_RUNWAY_PAD_RIGHT = 4;
const CTB_TOGGLE_GAP_LEFT = 6;
const CTB_MIN_TRAVEL_PX = 48;

function ctbClamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

/**
 * Pure two-layer synchronized linear kinematics for Liquid Glass Runway Reveal.
 *
 * Layer 1 (Liquid Glass Runway — Tier 1 G1):
 *   Starts at T = 0ms, moves linearly over `travelMs` across `distancePx` at speed v = distancePx / travelMs.
 *
 * Layer 2 (Rolling Toolbar Items — Tier 3 G3):
 *   Starts at T = delayMs (default 300ms), moves linearly over `travelMs` at the EXACT SAME speed v.
 *
 * Because both layers are deterministic functions of a single scalar clock `tMs` in [0, travelMs + delayMs]:
 *   - Expanding (tMs: 0 -> travelMs + delayMs): glass leads items by exactly delayMs (300ms) at identical velocity v.
 *   - Collapsing (tMs: travelMs + delayMs -> 0): items begin rolling back first while glass stays intact for 300ms,
 *     then glass retracts at identical velocity v — items NEVER float over bare background.
 *   - Mid-flight reversal: flipping clock direction from current tMs produces zero jump and zero layer desync.
 */
function computeRunwayFrame({
  tMs = 0,
  travelMs = 320,
  delayMs = 300,
  distancePx = 400,
  collapsedWidthPx = 36,
} = {}) {
  const safeTravel = Math.max(0, Number(travelMs) || 0);
  const safeDelay = Math.max(0, Number(delayMs) || 0);
  const safeDist = Math.max(0, Number(distancePx) || 0);
  const safeCollapsed = Math.max(24, Number(collapsedWidthPx) || 36);
  const totalMs = safeTravel + safeDelay;
  const t = ctbClamp(Number(tMs) || 0, 0, totalMs);

  let glassProgress;
  let itemsProgress;

  if (safeTravel <= 0) {
    glassProgress = t > 0 ? 1 : 0;
    itemsProgress = t >= totalMs && totalMs > 0 ? 1 : t > 0 && safeDelay <= 0 ? 1 : 0;
  } else {
    glassProgress = ctbClamp(t / safeTravel, 0, 1);
    itemsProgress = ctbClamp((t - safeDelay) / safeTravel, 0, 1);
  }

  const glassOpenPx = safeDist * glassProgress;
  const itemsOpenPx = safeDist * itemsProgress;
  const runwayWidthPx = safeCollapsed + glassOpenPx;
  const itemsTranslateXPx = safeDist - itemsOpenPx;
  const velocityPxPerMs = safeTravel > 0 ? safeDist / safeTravel : 0;

  return {
    tMs: t,
    totalMs,
    travelMs: safeTravel,
    delayMs: safeDelay,
    distancePx: safeDist,
    collapsedWidthPx: safeCollapsed,
    glassProgress,
    itemsProgress,
    glassOpenPx,
    itemsOpenPx,
    runwayWidthPx,
    itemsTranslateXPx,
    velocityPxPerMs,
  };
}

function ctbReadStoredExpanded() {
  try {
    const raw = window.localStorage?.getItem(CTB_STORAGE_KEY);
    if (raw === '1') return true;
    if (raw === '0') return false;
  } catch {
    // ignore storage restriction
  }
  return null;
}

function ctbWriteStoredExpanded(expanded) {
  try {
    window.localStorage?.setItem(CTB_STORAGE_KEY, expanded ? '1' : '0');
  } catch {
    // ignore storage restriction
  }
}

function ctbCreateChevronSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('agy-lgc-ctb-chevron');

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M10.25 3.5L5.75 8L10.25 12.5');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.85');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

class CollapsibleToolbarController {
  constructor({ config, onConfigPatch, isReducedMotion } = {}) {
    this.config = config;
    this.onConfigPatch = onConfigPatch || (() => {});
    this.isReducedMotion = isReducedMotion || (() => false);

    this.toolbar = null;
    this.runwayEl = null;
    this.toggleBtn = null;
    this.resizeObserver = null;
    this.mutationObserver = null;
    this.windowResizeHandler = null;

    this.expanded = this._resolveInitialExpanded(config);
    this.animating = false;
    this.rafId = null;
    this.lastTickMs = 0;

    const ctb = this._ctbConfig();
    this.travelMs = ctb.runwayDurationMs;
    this.delayMs = ctb.runwayDelayMs;
    this.clockMs = this.expanded ? this.travelMs + this.delayMs : 0;

    this.metrics = {
      anchorX: 0,
      rightOffset: 0,
      collapsedWidthPx: 36,
      distancePx: 420,
      items: [],
    };
    this.appliedDx = 0;
    this._syncingDom = false;
  }

  _ctbConfig() {
    const c = this.config?.collapsibleToolbar || {};
    return {
      enabled: c.enabled !== false,
      defaultExpanded: Boolean(c.defaultExpanded),
      rememberState: c.rememberState !== false,
      expanded: Boolean(c.expanded),
      runwayDelayMs: Number.isFinite(Number(c.runwayDelayMs)) ? Number(c.runwayDelayMs) : 300,
      runwayDurationMs: Number.isFinite(Number(c.runwayDurationMs)) ? Number(c.runwayDurationMs) : 320,
    };
  }

  _resolveInitialExpanded(config) {
    const c = config?.collapsibleToolbar || {};
    if (c.rememberState !== false) {
      if (typeof c.expanded === 'boolean') return c.expanded;
      const stored = ctbReadStoredExpanded();
      if (stored !== null) return stored;
    }
    return Boolean(c.defaultExpanded);
  }

  _getNativeItemElements() {
    if (!this.toolbar) return [];
    const out = [];
    for (const child of Array.from(this.toolbar.children)) {
      if (!child || child.nodeType !== 1) continue;
      if (child.hasAttribute('data-agy-lgc-ctb-own')) continue;
      if (child.tagName === 'STYLE' || child.tagName === 'SCRIPT') continue;
      out.push(child);
    }
    return out;
  }

  attach(toolbarEl) {
    const ctb = this._ctbConfig();
    if (!toolbarEl || !ctb.enabled || !this.config?.enabled) {
      this.detach();
      return;
    }

    if (this.toolbar === toolbarEl && this.runwayEl?.isConnected && this.toggleBtn?.isConnected) {
      this._ensureOwnElementOrder();
      return;
    }

    this.detach();
    this.toolbar = toolbarEl;

    // Remove any stale orphaned own nodes (e.g. from hot-reload)
    for (const stale of Array.from(toolbarEl.querySelectorAll('[data-agy-lgc-ctb-own]'))) {
      stale.remove();
    }

    // Layer 1: Tier-1 Liquid Glass Runway (right-anchored, expands leftward)
    const runway = document.createElement('div');
    runway.className = 'agy-lgc-ctb-runway';
    runway.setAttribute('data-agy-lgc-ctb-own', 'runway');
    runway.setAttribute('aria-hidden', 'true');

    // Compact anchor Toggle Button (Chevron ‹ collapsed / › expanded)
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'agy-lgc-ctb-toggle';
    toggle.setAttribute('data-agy-lgc-ctb-own', 'toggle');
    toggle.setAttribute('data-testid', 'agy-lgc-toolbar-toggle');
    toggle.appendChild(ctbCreateChevronSvg());

    toggle.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.toggle();
    });

    this.runwayEl = runway;
    this.toggleBtn = toggle;

    this._syncingDom = true;
    toolbarEl.setAttribute('data-agy-lgc-ctb', '1');
    // Insert runway BEFORE native items in DOM order so Electron app-region hit-testing never masks native buttons
    toolbarEl.insertBefore(runway, toolbarEl.firstChild);
    toolbarEl.appendChild(toggle);
    this._syncingDom = false;

    // Reset clock to match persisted expanded state on first attach
    this.travelMs = ctb.runwayDurationMs;
    this.delayMs = ctb.runwayDelayMs;
    this.clockMs = this.expanded ? this.travelMs + this.delayMs : 0;
    this.appliedDx = 0;

    this._updateToggleAccessibility();
    this._measureAndRender();

    // Watch toolbar / header resize & native async children (e.g. plugin icons appearing late)
    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(() => {
        if (!this.animating) {
          this._measureAndRender();
        } else {
          this._measure();
        }
      });
      this.resizeObserver.observe(toolbarEl);
      if (toolbarEl.parentElement) {
        this.resizeObserver.observe(toolbarEl.parentElement);
      }
    }

    if (typeof MutationObserver === 'function') {
      this.mutationObserver = new MutationObserver(() => {
        if (this._syncingDom) return;
        this._ensureOwnElementOrder();
        if (!this.animating) {
          this._measureAndRender();
        } else {
          this._measure();
        }
      });
      this.mutationObserver.observe(toolbarEl, { childList: true });
    }

    this.windowResizeHandler = () => {
      if (!this.animating) this._measureAndRender();
      else this._measure();
    };
    window.addEventListener('resize', this.windowResizeHandler, { passive: true });
  }

  _ensureOwnElementOrder() {
    if (!this.toolbar || !this.toggleBtn || !this.runwayEl) return;
    if (this.toolbar.firstElementChild !== this.runwayEl) {
      this._syncingDom = true;
      this.toolbar.insertBefore(this.runwayEl, this.toolbar.firstChild);
      this._syncingDom = false;
    }
    if (this.toolbar.lastElementChild !== this.toggleBtn) {
      this._syncingDom = true;
      this.toolbar.appendChild(this.toggleBtn);
      this._syncingDom = false;
    }
  }

  updateConfig(nextConfig) {
    const prev = this._ctbConfig();
    this.config = nextConfig;
    if (this._emittingPatch) return;
    const next = this._ctbConfig();

    if (!nextConfig?.enabled || !next.enabled) {
      this.detach();
      return;
    }

    const prevTotal = this.travelMs + this.delayMs;
    const ratio = prevTotal > 0 ? ctbClamp(this.clockMs / prevTotal, 0, 1) : this.expanded ? 1 : 0;
    this.travelMs = next.runwayDurationMs;
    this.delayMs = next.runwayDelayMs;
    const newTotal = this.travelMs + this.delayMs;

    if (!this.animating) {
      this.clockMs = this.expanded ? newTotal : 0;
    } else {
      this.clockMs = ratio * newTotal;
    }

    // If external Studio/config explicitly changed expanded state (e.g. Reset to Default)
    if (typeof next.expanded === 'boolean' && next.expanded !== prev.expanded && next.expanded !== this.expanded) {
      this.setExpanded(next.expanded, { persist: false });
      return;
    }

    if (this.toolbar && this.toolbar.isConnected) {
      this._measureAndRender();
    }
  }

  toggle() {
    this.setExpanded(!this.expanded, { persist: true });
  }

  setExpanded(nextExpanded, { persist = true, immediate = false } = {}) {
    const target = Boolean(nextExpanded);
    const changed = target !== this.expanded;
    this.expanded = target;

    const ctb = this._ctbConfig();
    this.travelMs = ctb.runwayDurationMs;
    this.delayMs = ctb.runwayDelayMs;
    const totalMs = this.travelMs + this.delayMs;

    this._updateToggleAccessibility();

    if (this.toolbar && this.toolbar.isConnected) {
      this._measure();

      const reduced = immediate || Boolean(this.isReducedMotion());
      if (reduced || totalMs <= 0) {
        this._cancelRaf();
        this.animating = false;
        this.clockMs = target ? totalMs : 0;
        this._applyFrame(this._computeCurrentFrame());
      } else {
        // Start or seamlessly reverse unified linear rAF timeline from current clockMs!
        this.animating = true;
        this.lastTickMs = performance.now();
        this.toolbar.setAttribute('data-agy-lgc-ctb-state', target ? 'expanding' : 'collapsing');

        if (!this.rafId) {
          this.rafId = requestAnimationFrame((now) => this._tick(now));
        }
      }
    }

    if (persist) {
      if (ctb.rememberState) {
        ctbWriteStoredExpanded(target);
      }
      if (changed) {
        this._emittingPatch = true;
        try {
          this.onConfigPatch({ collapsibleToolbar: { expanded: target } });
        } finally {
          this._emittingPatch = false;
        }
      }
    }
  }

  _tick(now) {
    this.rafId = null;
    if (!this.toolbar || !this.toolbar.isConnected) {
      this.animating = false;
      return;
    }

    const dt = ctbClamp(now - this.lastTickMs, 0, 64);
    this.lastTickMs = now;

    const totalMs = this.travelMs + this.delayMs;
    const targetMs = this.expanded ? totalMs : 0;
    const dir = this.expanded ? 1 : -1;

    this.clockMs = ctbClamp(this.clockMs + dir * dt, 0, totalMs);

    const frame = this._computeCurrentFrame();
    const reached = (this.expanded && this.clockMs >= totalMs - 0.01) || (!this.expanded && this.clockMs <= 0.01);

    if (reached) {
      this.clockMs = targetMs;
      this.animating = false;
      this._applyFrame(this._computeCurrentFrame());
      return;
    }

    this._applyFrame(frame);
    this.rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  _computeCurrentFrame() {
    return computeRunwayFrame({
      tMs: this.clockMs,
      travelMs: this.travelMs,
      delayMs: this.delayMs,
      distancePx: this.metrics.distancePx,
      collapsedWidthPx: this.metrics.collapsedWidthPx,
    });
  }

  _measure() {
    if (!this.toolbar || !this.toggleBtn) return;

    const tbRect = this.toolbar.getBoundingClientRect();
    const toggleRect = this.toggleBtn.getBoundingClientRect();
    if (tbRect.width <= 0 || toggleRect.width <= 0) return;

    // Responsive compact mode when header viewport gets tight
    const headerEl = this.toolbar.parentElement;
    const headerW = headerEl ? headerEl.getBoundingClientRect().width : window.innerWidth;
    const compact = headerW > 0 && headerW < 860;
    if (compact) {
      this.toolbar.setAttribute('data-agy-lgc-ctb-compact', '1');
    } else {
      this.toolbar.removeAttribute('data-agy-lgc-ctb-compact');
    }

    const rightOffset = Math.max(0, Math.round((tbRect.right - toggleRect.right - CTB_RUNWAY_PAD_RIGHT) * 10) / 10);
    const collapsedWidthPx = Math.max(32, Math.round(toggleRect.width + CTB_RUNWAY_PAD_RIGHT * 2));
    // Exact left edge of the collapsed runway pill in toolbar-local coordinates
    const collapsedLeftX = toggleRect.left - tbRect.left - CTB_RUNWAY_PAD_RIGHT;
    const anchorX = collapsedLeftX;

    const nativeEls = this._getNativeItemElements();
    const items = [];
    let minRestLeft = anchorX;

    for (const el of nativeEls) {
      const r = el.getBoundingClientRect();
      // Undo currently applied translateX so measurements stay 100% invariant mid-animation
      const restLeft = r.left - tbRect.left - this.appliedDx;
      const restRight = r.right - tbRect.left - this.appliedDx;
      const width = Math.max(0, r.width);
      items.push({ el, restLeft, restRight, width });
      if (width > 0.5 && restLeft < minRestLeft) {
        minRestLeft = restLeft;
      }
    }

    // Symmetrical left breathing room so expanded pill matches right curvature cleanly
    const targetLeftX = minRestLeft - CTB_RUNWAY_PAD_LEFT;
    const rawDist = Math.round(collapsedLeftX - targetLeftX);
    const distancePx = Math.max(CTB_MIN_TRAVEL_PX, rawDist);

    this.metrics = {
      anchorX,
      rightOffset,
      collapsedWidthPx,
      distancePx,
      items,
      tbWidth: tbRect.width,
      toggleGapLeft: CTB_TOGGLE_GAP_LEFT,
    };
  }

  _measureAndRender() {
    this._measure();
    this._applyFrame(this._computeCurrentFrame());
  }

  _applyFrame(frame) {
    if (!this.toolbar || !this.runwayEl) return;

    const { anchorX, rightOffset, items } = this.metrics;

    // Layer 1: Tier-1 Liquid Glass Runway (anchored right, expands left)
    const nextRight = `${rightOffset}px`;
    const nextWidth = `${frame.runwayWidthPx.toFixed(2)}px`;
    if (this.runwayEl.style.right !== nextRight) this.runwayEl.style.right = nextRight;
    if (this.runwayEl.style.width !== nextWidth) this.runwayEl.style.width = nextWidth;

    const isSettledExpanded = !this.animating && this.expanded && frame.itemsProgress >= 0.9999;
    const isSettledCollapsed = !this.animating && !this.expanded && frame.itemsProgress <= 0.0001;

    if (isSettledExpanded) {
      if (this.toolbar.getAttribute('data-agy-lgc-ctb-state') !== 'expanded') {
        this.toolbar.setAttribute('data-agy-lgc-ctb-state', 'expanded');
      }
      this.appliedDx = 0;
      for (const item of items) {
        if (item.el.style.transform) item.el.style.transform = '';
        if (item.el.style.clipPath) item.el.style.clipPath = '';
        if (item.el.style.webkitClipPath) item.el.style.webkitClipPath = '';
        if (item.el.style.visibility) item.el.style.visibility = '';
        if (item.el.style.pointerEvents) item.el.style.pointerEvents = '';
        if (item.el.hasAttribute('data-agy-lgc-ctb-hidden')) item.el.removeAttribute('data-agy-lgc-ctb-hidden');
      }
      return;
    }

    if (isSettledCollapsed) {
      if (this.toolbar.getAttribute('data-agy-lgc-ctb-state') !== 'collapsed') {
        this.toolbar.setAttribute('data-agy-lgc-ctb-state', 'collapsed');
      }
      const dx = frame.itemsTranslateXPx;
      this.appliedDx = dx;
      const tf = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
      for (const item of items) {
        if (item.el.style.transform !== tf) item.el.style.transform = tf;
        if (item.el.style.clipPath !== 'inset(0 100% 0 0)') {
          item.el.style.clipPath = 'inset(0 100% 0 0)';
          item.el.style.webkitClipPath = 'inset(0 100% 0 0)';
        }
        if (item.el.style.visibility !== 'hidden') item.el.style.visibility = 'hidden';
        if (item.el.style.pointerEvents !== 'none') item.el.style.pointerEvents = 'none';
        if (!item.el.hasAttribute('data-agy-lgc-ctb-hidden')) item.el.setAttribute('data-agy-lgc-ctb-hidden', '1');
      }
      return;
    }

    // Active animation frame: Layer 2 items roll linearly strictly inside [glassLeft, anchorX]
    const nextState = this.expanded ? 'expanding' : 'collapsing';
    if (this.toolbar.getAttribute('data-agy-lgc-ctb-state') !== nextState) {
      this.toolbar.setAttribute('data-agy-lgc-ctb-state', nextState);
    }
    const dx = frame.itemsTranslateXPx;
    this.appliedDx = dx;
    const glassLeft = anchorX - frame.glassOpenPx;

    for (const item of items) {
      if (frame.itemsProgress <= 0.0001 || item.width <= 0.5) {
        item.el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
        item.el.style.clipPath = 'inset(0 100% 0 0)';
        item.el.style.webkitClipPath = 'inset(0 100% 0 0)';
        item.el.style.visibility = 'hidden';
        item.el.style.pointerEvents = 'none';
        item.el.setAttribute('data-agy-lgc-ctb-hidden', '1');
        continue;
      }

      const curL = item.restLeft + dx;
      const curR = item.restRight + dx;
      const clipLeft = Math.max(0, glassLeft - curL);
      const clipRight = Math.max(0, curR - anchorX);

      if (clipLeft + clipRight >= item.width - 0.5) {
        item.el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
        item.el.style.clipPath = 'inset(0 100% 0 0)';
        item.el.style.webkitClipPath = 'inset(0 100% 0 0)';
        item.el.style.visibility = 'hidden';
        item.el.style.pointerEvents = 'none';
        item.el.setAttribute('data-agy-lgc-ctb-hidden', '1');
      } else {
        const clipVal = `inset(-16px ${clipRight.toFixed(2)}px -16px ${clipLeft.toFixed(2)}px)`;
        item.el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
        item.el.style.clipPath = clipVal;
        item.el.style.webkitClipPath = clipVal;
        item.el.style.visibility = 'visible';
        item.el.style.pointerEvents = frame.itemsProgress > 0.92 ? 'auto' : 'none';
        item.el.removeAttribute('data-agy-lgc-ctb-hidden');
      }
    }
  }

  _updateToggleAccessibility() {
    if (!this.toggleBtn) return;
    const label = this.expanded ? '收起工具栏' : '展开工具栏';
    this.toggleBtn.setAttribute('aria-expanded', this.expanded ? 'true' : 'false');
    this.toggleBtn.setAttribute('aria-label', label);
    this.toggleBtn.setAttribute('title', label);
    this.toggleBtn.classList.toggle('is-expanded', this.expanded);
  }

  getState() {
    const frame = this._computeCurrentFrame();
    return {
      attached: Boolean(this.toolbar && this.toolbar.isConnected),
      expanded: this.expanded,
      animating: this.animating,
      state: this.toolbar?.getAttribute('data-agy-lgc-ctb-state') || 'detached',
      nativeItemCount: this._getNativeItemElements().length,
      frame,
      metrics: {
        anchorX: this.metrics.anchorX,
        rightOffset: this.metrics.rightOffset,
        collapsedWidthPx: this.metrics.collapsedWidthPx,
        distancePx: this.metrics.distancePx,
      },
    };
  }

  _cancelRaf() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  detach() {
    this._cancelRaf();
    this.animating = false;

    if (this.resizeObserver) {
      try {
        this.resizeObserver.disconnect();
      } catch {
        // ignore
      }
      this.resizeObserver = null;
    }
    if (this.mutationObserver) {
      try {
        this.mutationObserver.disconnect();
      } catch {
        // ignore
      }
      this.mutationObserver = null;
    }
    if (this.windowResizeHandler) {
      window.removeEventListener('resize', this.windowResizeHandler);
      this.windowResizeHandler = null;
    }

    if (this.toolbar) {
      for (const el of this._getNativeItemElements()) {
        el.style.transform = '';
        el.style.clipPath = '';
        el.style.webkitClipPath = '';
        el.style.visibility = '';
        el.style.pointerEvents = '';
        el.removeAttribute('data-agy-lgc-ctb-hidden');
      }
      this.toolbar.removeAttribute('data-agy-lgc-ctb');
      this.toolbar.removeAttribute('data-agy-lgc-ctb-state');
      this.toolbar.removeAttribute('data-agy-lgc-ctb-compact');
      this.toolbar.style.removeProperty('--lgc-ctb-glass-p');
      this.toolbar.style.removeProperty('--lgc-ctb-items-p');
      this.toolbar.style.removeProperty('--lgc-ctb-runway-w');
    }

    if (this.runwayEl) {
      this.runwayEl.remove();
      this.runwayEl = null;
    }
    if (this.toggleBtn) {
      this.toggleBtn.remove();
      this.toggleBtn = null;
    }

    this.toolbar = null;
    this.appliedDx = 0;
  }

  destroy() {
    this.detach();
  }
}

// --- module: src/ui/global-glass-enhancer.mjs ---
// Global Antigravity Liquid Glass Micro-Animation & Segmented-Pill Enhancer.
// Zero-idle-CPU, event-delegated + shallow portal observer (`subtree: false` on body):
// 1. Mounts & glides spring Liquid Glass pills inside `[data-slot="toggle-group"]` across the entire app
//    (Customizations Installed/Marketplace tabs, Code Block Preview/Raw toggle, Diff mode, Automations).
// 2. Detects non-Settings global dialogs/palettes (`[data-testid="fastpick"]`, Confirm/Media/MCP modals,
//    `[data-testid="bottom-sheet"]`) so background animations pause and bottom bar retracts smoothly.
// 3. Cleans up 100% of injected DOM nodes and attributes on disable/detach.

const GGE_OWN_ATTR = 'data-agy-lgc-own';
const GGE_SEG_ATTR = 'data-agy-lgc-global-seg';

function ggeSafeQueryAll(root, selector) {
  if (!root || !selector || typeof root.querySelectorAll !== 'function') return [];
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function ggeIsActiveToggleBtn(el) {
  if (!el || typeof el.getAttribute !== 'function') return false;
  if (el.getAttribute('aria-pressed') === 'true') return true;
  if (el.hasAttribute?.('data-pressed')) return true;
  if (el.getAttribute('aria-checked') === 'true') return true;
  if (el.getAttribute('aria-selected') === 'true') return true;
  if (el.getAttribute('data-state') === 'on' || el.getAttribute('data-state') === 'active') return true;
  return false;
}

function ggeIsOpenDialogNode(el) {
  if (!el || !el.isConnected) return false;
  if (el.hasAttribute?.('hidden') || el.hasAttribute?.('data-closed') || el.getAttribute?.('aria-hidden') === 'true') {
    return false;
  }
  const r = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
  if (!r || r.width < 80 || r.height < 60) return false;
  return true;
}

class GlobalGlassEnhancer {
  constructor({ win = window, doc = document, isReducedMotion = () => false, onModalStateChange = null } = {}) {
    this.win = win;
    this.doc = doc;
    this.isReducedMotion = isReducedMotion;
    this.onModalStateChange = onModalStateChange;

    this.enabled = false;
    this.microAnimations = true;
    this.modalsEnabled = true;

    this.segmentedGroups = new Map(); // groupEl -> pillEl
    this._observedPortals = new Set();
    this._bodyObs = null;
    this._portalObs = null;
    this._segRaf = 0;
    this._transitionRaf = 0;
    this._modalRaf = 0;
    this._lastModalOpen = false;
    this._abort = null;
  }

  sync(config) {
    const gs = config?.globalSurfaces || {};
    const wantEnabled = Boolean(config?.enabled && config?.glassEnabled !== false);
    const wantMicro = wantEnabled && gs.microAnimations !== false;
    const wantModals = wantEnabled && gs.modalsAndPopovers !== false;

    this.microAnimations = wantMicro;
    this.modalsEnabled = wantModals;

    if (!wantEnabled || (!wantMicro && !wantModals)) {
      if (this.enabled) this.detach();
      return;
    }

    if (!this.enabled) {
      this.attach();
    } else {
      if (wantMicro) this.scheduleSegmentedSync(true);
      else this._clearSegmentedPills();
      this._scheduleModalCheck();
    }
  }

  attach() {
    if (this.enabled || !this.doc?.body) return;
    this.enabled = true;
    this._abort = new AbortController();
    const sig = this._abort.signal;

    const onInteract = (e) => {
      if (!this.enabled || !this.microAnimations) return;
      const t = e.target;
      if (!t || typeof t.closest !== 'function') return;
      if (t.closest('.settings-modal-container')) return;
      const grp = t.closest('[data-slot="toggle-group"]');
      if (grp) {
        this.win.requestAnimationFrame(() => this.scheduleSegmentedSync(false));
        return;
      }
      // Skip conversation-switch clicks so React's initial chat mount runs with zero mid-frame toggle-group scans
      if (t.closest('[data-testid="conversation-row-sidebar"], .agy-sidebar-row, [data-agy-lgc-sw-bar="1"]')) return;
      // Nav clicks (e.g. Plugins / Automations / Aux tabs) may mount new toggle-groups next frame
      if (t.closest('button, a, [role="tab"]')) {
        this.win.setTimeout(() => {
          if (this.enabled && this.microAnimations) this.scheduleSegmentedSync(true);
        }, 48);
      }
    };

    this.doc.addEventListener('click', onInteract, { passive: true, capture: true, signal: sig });
    this.win.addEventListener('resize', () => this.scheduleSegmentedSync(true), { passive: true, signal: sig });

    if (typeof this.win.MutationObserver === 'function') {
      this._portalObs = new this.win.MutationObserver(() => {
        this._scheduleModalCheck();
      });

      this._bodyObs = new this.win.MutationObserver((mutations) => {
        let portalsChanged = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          for (const n of m.addedNodes) {
            if (n.nodeType === 1 && !n.hasAttribute?.(GGE_OWN_ATTR)) {
              if (n.hasAttribute?.('data-base-ui-portal') || n.matches?.('[data-testid="fastpick"], [data-testid="bottom-sheet"]')) {
                this._observePortalNode(n);
                portalsChanged = true;
              }
            }
          }
          if (m.removedNodes.length > 0) portalsChanged = true;
        }
        if (portalsChanged) this._scheduleModalCheck();
      });

      // Shallow observation ONLY (`subtree: false`) — zero cost during chat streaming!
      this._bodyObs.observe(this.doc.body, { childList: true });
      for (const p of ggeSafeQueryAll(this.doc.body, ':scope > [data-base-ui-portal]')) {
        this._observePortalNode(p);
      }
    }

    if (this.microAnimations) this.scheduleSegmentedSync(true);
    this._scheduleModalCheck();
  }

  _observePortalNode(portalEl) {
    if (!portalEl || !this._portalObs || this._observedPortals.has(portalEl)) return;
    this._observedPortals.add(portalEl);
    this._portalObs.observe(portalEl, { childList: true });
  }

  _scheduleModalCheck() {
    if (!this.enabled || this._modalRaf) return;
    this._modalRaf = this.win.requestAnimationFrame(() => {
      this._modalRaf = 0;
      if (!this.enabled || !this.doc) return;
      let anyOpen = false;
      const candidates = ggeSafeQueryAll(
        this.doc,
        '[data-testid="fastpick"], [data-testid="bottom-sheet"], [data-base-ui-portal] [role="dialog"].agy-dialog:not(.settings-modal-container)',
      );
      for (let i = 0; i < candidates.length; i++) {
        if (ggeIsOpenDialogNode(candidates[i])) {
          anyOpen = true;
          break;
        }
      }
      if (anyOpen !== this._lastModalOpen) {
        this._lastModalOpen = anyOpen;
        this.onModalStateChange?.(anyOpen);
      }
    });
  }

  scheduleSegmentedSync(instant = false) {
    if (!this.enabled || !this.microAnimations || this._segRaf) return;
    this._segRaf = this.win.requestAnimationFrame(() => {
      this._segRaf = 0;
      this._syncGlobalSegmentedControls(instant);
    });
  }

  _syncGlobalSegmentedControls(instant = false) {
    if (!this.enabled || !this.microAnimations || !this.doc?.body) return;
    const allGroups = ggeSafeQueryAll(this.doc.body, '[data-slot="toggle-group"]').filter(
      (grp) => !grp.closest?.('.settings-modal-container') && !grp.closest?.('[data-agy-lgc-studio-root]'),
    );

    // Phase 1: READ ONLY — measure all visible toggle-groups & active buttons before touching DOM
    const plans = [];
    for (let i = 0; i < allGroups.length; i++) {
      const grp = allGroups[i];
      const rect = grp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const btns = ggeSafeQueryAll(grp, 'button, [role="radio"], [role="tab"]');
      const activeBtn = btns.find((b) => ggeIsActiveToggleBtn(b));
      const bRect = activeBtn ? activeBtn.getBoundingClientRect() : null;
      plans.push({ grp, rect, activeBtn, bRect });
    }

    // Phase 2: WRITE ONLY — clean detached pills and update active pill transforms
    for (const [grp, pill] of Array.from(this.segmentedGroups.entries())) {
      if (!grp.isConnected || !allGroups.includes(grp)) {
        if (pill?.parentNode) pill.parentNode.removeChild(pill);
        grp.removeAttribute?.(GGE_SEG_ATTR);
        this.segmentedGroups.delete(grp);
      }
    }

    const reduce = Boolean(this.isReducedMotion());
    const restorePills = [];

    for (let i = 0; i < plans.length; i++) {
      const { grp, rect, activeBtn, bRect } = plans[i];
      let pill = this.segmentedGroups.get(grp);
      let isNew = false;
      if (!pill || !pill.isConnected) {
        pill = this.doc.createElement('div');
        pill.className = 'agy-lgc-seg-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.setAttribute(GGE_OWN_ATTR, '1');
        grp.insertBefore(pill, grp.firstChild);
        grp.setAttribute(GGE_SEG_ATTR, '1');
        this.segmentedGroups.set(grp, pill);
        isNew = true;
      }

      if (!activeBtn || !bRect) {
        if (pill.style.opacity !== '0') pill.style.opacity = '0';
        continue;
      }

      const leftPx = Math.max(2, bRect.left - rect.left);
      const widthPx = Math.max(14, bRect.width);
      const nextW = `${widthPx.toFixed(1)}px`;
      const nextTf = `translate3d(${leftPx.toFixed(1)}px, 0, 0)`;

      if (instant || isNew || reduce) {
        pill.style.transition = 'none';
        if (!reduce) restorePills.push(pill);
      } else if (pill.style.transition) {
        pill.style.removeProperty('transition');
      }
      if (pill.style.opacity !== '1') pill.style.opacity = '1';
      if (pill.style.width !== nextW) pill.style.width = nextW;
      if (pill.style.transform !== nextTf) pill.style.transform = nextTf;
    }

    if (restorePills.length > 0) {
      if (this._transitionRaf) this.win.cancelAnimationFrame(this._transitionRaf);
      this._transitionRaf = this.win.requestAnimationFrame(() => {
        this._transitionRaf = 0;
        for (const p of restorePills) {
          if (p.isConnected) p.style.removeProperty('transition');
        }
      });
    }
  }

  _clearSegmentedPills() {
    for (const [grp, pill] of this.segmentedGroups.entries()) {
      if (pill?.parentNode) pill.parentNode.removeChild(pill);
      grp?.removeAttribute?.(GGE_SEG_ATTR);
    }
    this.segmentedGroups.clear();
  }

  isAnyModalOpen() {
    return this._lastModalOpen;
  }

  detach() {
    this.enabled = false;
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    if (this._segRaf) {
      this.win.cancelAnimationFrame(this._segRaf);
      this._segRaf = 0;
    }
    if (this._transitionRaf) {
      this.win.cancelAnimationFrame(this._transitionRaf);
      this._transitionRaf = 0;
    }
    if (this._modalRaf) {
      this.win.cancelAnimationFrame(this._modalRaf);
      this._modalRaf = 0;
    }
    if (this._bodyObs) {
      this._bodyObs.disconnect();
      this._bodyObs = null;
    }
    if (this._portalObs) {
      this._portalObs.disconnect();
      this._portalObs = null;
    }
    this._observedPortals.clear();
    this._clearSegmentedPills();
    if (this._lastModalOpen) {
      this._lastModalOpen = false;
      this.onModalStateChange?.(false);
    }
  }

  destroy() {
    this.detach();
  }
}

// --- module: src/host/runtime-entry.mjs ---
// Antigravity Host Runtime Entrypoint (bundled into dist/host-runtime.js & Userscript).
// Supports bidirectional sync over both HTTP/SSE (on loopback HTTP workbench) and
// pendingHostPatch queue (for HTTPS Antigravity host where Mixed Content blocks HTTP fetch).










const STORAGE_KEY = 'agy_liquid_glass_input_config_v1';

function bootLiquidGlassRuntime(options = {}) {
  const win = options.win || window;
  const doc = options.doc || document;

  const existing = win[DOM_IDS.globalKey];
  if (existing && typeof existing.destroy === 'function') {
    if (options.reuseIfSameVersion && existing.version === PLUGIN_VERSION) {
      if (options.initialConfig) existing.applyExternalConfig(options.initialConfig);
      return existing;
    }
    existing.destroy();
  }

  const sidecarOrigin = String(options.sidecarOrigin || '').replace(/\/+$/, '');
  const sidecarToken = String(options.sidecarToken || '');
  const isHttpsHost = win.location?.protocol === 'https:';
  const canDirectHttp = Boolean(sidecarOrigin) && (!isHttpsHost || sidecarOrigin.startsWith('https:'));

  let config = loadInitialConfig(win, options.initialConfig);
  let pendingHostConfig = null;
  let sse = null;
  let syncTimer = 0;
  let saveLocalTimer = 0;
  let destroyed = false;
  let configRevision = 0;

  let sessionSwitcher = null;
  let settingsModalOpen = false;
  let otherModalOpen = false;
  const restoreNavAlignMemoizer = installHostSettingsNavAlignMemoizer(win);

  function syncAnyModalOpenState() {
    const anyOpen = Boolean(settingsModalOpen || otherModalOpen);
    if (doc?.documentElement) {
      if (anyOpen) doc.documentElement.setAttribute('data-agy-lgc-modal-open', '1');
      else doc.documentElement.removeAttribute('data-agy-lgc-modal-open');
    }
    sessionSwitcher?.setBottomRetracted(anyOpen, { reducedMotion: adapter.isReducedMotion() });
  }

  function isOpticalOnlyPatch(patch) {
    if (!patch || typeof patch !== 'object') return false;
    const keys = Object.keys(patch);
    if (keys.length === 0) return false;
    const allowed = new Set(['material', 'refraction', 'animation', 'themeMode', 'performanceMode', 'reducedMotion', 'glassEnabled', 'activePresetId']);
    return keys.every((k) => allowed.has(k));
  }

  const adapter = new ComposerAdapter({
    win,
    doc,
    onTelemetry: (tel) => {
      controlCenter.update(config, tel.theme);
      syncSessionSwitcher(tel);
      syncCollapsibleToolbar();
    },
    onSettingsOpenChange: (isOpen) => {
      settingsModalOpen = Boolean(isOpen);
      syncAnyModalOpenState();
    },
    onLayoutChange: () => {
      sessionSwitcher?.reposition();
    },
  });

  const globalEnhancer = new GlobalGlassEnhancer({
    win,
    doc,
    isReducedMotion: () => adapter.isReducedMotion(),
    onModalStateChange: (isOpen) => {
      otherModalOpen = Boolean(isOpen);
      syncAnyModalOpenState();
    },
  });

  const collapsibleToolbar = new CollapsibleToolbarController({
    config,
    onConfigPatch: (patch) => api.updateConfig(patch),
    isReducedMotion: () => adapter.isReducedMotion(),
  });

  let lastToolbarConfigRef = null;
  function syncCollapsibleToolbar() {
    if (config !== lastToolbarConfigRef) {
      lastToolbarConfigRef = config;
      collapsibleToolbar.updateConfig(config);
    }
    if (config.enabled && config.collapsibleToolbar?.enabled !== false) {
      const tb = doc.querySelector('[data-testid="pane-titlebar-toolbar"]');
      if (tb && (tb !== collapsibleToolbar.toolbar || !collapsibleToolbar.runwayEl?.isConnected)) {
        collapsibleToolbar.attach(tb);
      }
    }
  }

  sessionSwitcher = new SessionSwitcherController({
    win,
    doc,
    onSwitch: (id) => adapter.switchToSession(id),
    onToggleFavorite: (id) => {
      const curFavs = Array.isArray(config.sessionSwitcher?.favoriteIds) ? config.sessionSwitcher.favoriteIds : [];
      const nextFavs = curFavs.includes(id) ? curFavs.filter((f) => f !== id) : [id, ...curFavs];
      api.updateConfig({ sessionSwitcher: { favoriteIds: nextFavs } });
    },
    onReorder: (orderIds) => {
      api.updateConfig({ sessionSwitcher: { customOrder: orderIds } });
    },
    onToggleReorderMode: () => {
      api.updateConfig({ sessionSwitcher: { reorderMode: !config.sessionSwitcher?.reorderMode } });
    },
  });

  function syncSessionSwitcher(tel = adapter.getTelemetry()) {
    const rawSessions = Array.isArray(tel?.sessions) ? tel.sessions : adapter.getSessionsSnapshot();
    const lists = buildSessionLists(rawSessions, config.sessionSwitcher || {});
    sessionSwitcher.update(config, tel?.theme || 'dark', lists);
  }

  const controlCenter = new FloatingControlCenter({
    win,
    doc,
    onPatch: (patch, opts) => api.updateConfig(patch, opts),
    onPreset: (presetId) => api.applyPreset(presetId),
    onReset: () => api.resetDefaults(),
    onOpenStudio: () => api.openStudio(),
  });

  function saveLocal(cfg, immediate = false) {
    const commit = () => {
      saveLocalTimer = 0;
      try {
        win.localStorage?.setItem(STORAGE_KEY, JSON.stringify(cfg));
      } catch {
        /* ignore */
      }
    };
    if (saveLocalTimer) {
      win.clearTimeout(saveLocalTimer);
      saveLocalTimer = 0;
    }
    if (immediate) {
      commit();
    } else {
      saveLocalTimer = win.setTimeout(commit, 140);
    }
  }

  function pushToSidecar(cfg) {
    pendingHostConfig = sanitizeConfig(cfg);
    if (!canDirectHttp || typeof win.fetch !== 'function') return;
    if (syncTimer) win.clearTimeout(syncTimer);
    syncTimer = win.setTimeout(() => {
      syncTimer = 0;
      const headers = { 'Content-Type': 'application/json' };
      if (sidecarToken) headers['X-Sidecar-Token'] = sidecarToken;
      win
        .fetch(`${sidecarOrigin}/api/config`, {
          method: 'POST',
          headers,
          body: JSON.stringify(cfg),
        })
        .then((r) => {
          if (r.ok) pendingHostConfig = null;
        })
        .catch(() => {});
    }, 60);
  }

  function connectSidecarEvents() {
    if (!canDirectHttp) return;
    const bootRev = configRevision;
    // Fetch fresh authoritative config from Sidecar immediately on boot (overrides stale localStorage unless mutated locally)
    if (typeof win.fetch === 'function') {
      win
        .fetch(`${sidecarOrigin}/api/config`)
        .then((r) => r.json())
        .then((res) => {
          if (!destroyed && configRevision === bootRev && res?.config) api.applyExternalConfig(res.config);
        })
        .catch(() => {});
    }
    if (typeof win.EventSource !== 'function') return;
    try {
      const url = sidecarToken
        ? `${sidecarOrigin}/api/events?token=${encodeURIComponent(sidecarToken)}`
        : `${sidecarOrigin}/api/events`;
      let initialSseHandled = false;
      sse = new win.EventSource(url);
      sse.addEventListener('config', (evt) => {
        if (destroyed) return;
        const isGreeting = !initialSseHandled;
        initialSseHandled = true;
        if (isGreeting && configRevision !== bootRev) return;
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed && typeof parsed === 'object') {
            api.applyExternalConfig(parsed);
          }
        } catch {
          /* ignore */
        }
      });
    } catch {
      /* ignore */
    }
  }

  function onKeyDown(e) {
    if (e.ctrlKey && e.altKey && !e.shiftKey && String(e.key).toLowerCase() === 'g') {
      e.preventDefault();
      const cc = config.controlCenter || {};
      if (!cc.visible) {
        api.updateConfig({ controlCenter: { visible: true, expanded: true } });
      } else {
        api.updateConfig({ controlCenter: { expanded: !cc.expanded } });
      }
      return;
    }
    if (e.ctrlKey && e.altKey && e.shiftKey && String(e.key).toLowerCase() === 'l') {
      e.preventDefault();
      api.setEnabled(false);
    }
  }

  const api = {
    version: PLUGIN_VERSION,
    sidecarOrigin,

    getConfig() {
      return sanitizeConfig(config);
    },

    consumePendingHostPatch() {
      const out = pendingHostConfig;
      pendingHostConfig = null;
      return out;
    },

    applyExternalConfig(nextCfg) {
      configRevision++;
      config = sanitizeConfig(nextCfg, config);
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      return config;
    },

    updateConfig(patch, opts = {}) {
      configRevision++;
      const prevEnabled = Boolean(config.enabled);
      config = mergeConfigPatch(config, patch);
      const fastOptical = prevEnabled && config.enabled && isOpticalOnlyPatch(patch);
      saveLocal(config, !fastOptical);
      if (fastOptical) {
        // Fast path for live glass sliders & presets: skips full DOM rescan, GPU env readback & session scrape!
        adapter.applyOpticalConfigFast(config, { liveScrub: Boolean(opts?.liveScrub) });
        controlCenter.update(config, adapter.getTelemetry().theme);
      } else {
        adapter.applyConfig(config);
        globalEnhancer.sync(config);
        controlCenter.update(config, adapter.getTelemetry().theme);
        syncSessionSwitcher();
        syncCollapsibleToolbar();
      }
      pushToSidecar(config);
      return config;
    },

    applyPreset(presetId) {
      const next = applyPresetToConfig(config, presetId);
      if (!next) return config;
      configRevision++;
      config = next;
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      pushToSidecar(config);
      return config;
    },

    resetDefaults() {
      configRevision++;
      config = sanitizeConfig({ ...DEFAULT_CONFIG, customPresets: config.customPresets || [] });
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      pushToSidecar(config);
      return config;
    },

    setEnabled(enabled) {
      return this.updateConfig({ enabled: Boolean(enabled) });
    },

    openStudio() {
      if (sidecarOrigin) {
        const url = sidecarToken
          ? `${sidecarOrigin}/?token=${encodeURIComponent(sidecarToken)}`
          : `${sidecarOrigin}/`;
        win.open(url, '_blank', 'noopener');
      } else if (typeof options.onOpenStudio === 'function') {
        options.onOpenStudio();
      }
    },

    rescan() {
      adapter.scanAndAttach();
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      return adapter.getTelemetry();
    },

    toggleToolbar() {
      collapsibleToolbar.toggle();
      return collapsibleToolbar.getState();
    },

    setToolbarExpanded(expanded, opts = {}) {
      collapsibleToolbar.setExpanded(Boolean(expanded), opts);
      return collapsibleToolbar.getState();
    },

    resetToolbarDefault() {
      api.updateConfig({
        collapsibleToolbar: {
          enabled: true,
          defaultExpanded: false,
          rememberState: true,
          expanded: false,
          runwayDelayMs: 300,
          runwayDurationMs: 320,
        },
      });
      return collapsibleToolbar.getState();
    },

    getToolbarState() {
      return collapsibleToolbar.getState();
    },

    getSettingsState() {
      return adapter.getSettingsState();
    },

    getBottomBarRunwayState() {
      return sessionSwitcher.getBottomRunwayState();
    },

    switchSession(id) {
      return adapter.switchToSession(id);
    },

    getSessions() {
      return adapter.getSessionsSnapshot();
    },

    getTelemetry() {
      return adapter.getTelemetry();
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      win.removeEventListener('keydown', onKeyDown, true);
      if (syncTimer) win.clearTimeout(syncTimer);
      if (saveLocalTimer) {
        win.clearTimeout(saveLocalTimer);
        saveLocalTimer = 0;
        try {
          win.localStorage?.setItem(STORAGE_KEY, JSON.stringify(config));
        } catch {
          /* ignore */
        }
      }
      if (sse) {
        try {
          sse.close();
        } catch {
          /* ignore */
        }
        sse = null;
      }
      collapsibleToolbar.destroy();
      globalEnhancer.destroy();
      sessionSwitcher.destroy();
      adapter.destroy();
      controlCenter.destroy();
      restoreNavAlignMemoizer();
      if (win[DOM_IDS.globalKey] === api) {
        delete win[DOM_IDS.globalKey];
      }
    },
  };

  adapter.start(config);
  globalEnhancer.sync(config);
  controlCenter.mount(config, adapter.getTelemetry().theme);
  syncSessionSwitcher();
  if (adapter.getSettingsState().open || globalEnhancer.isAnyModalOpen()) {
    settingsModalOpen = Boolean(adapter.getSettingsState().open);
    otherModalOpen = Boolean(globalEnhancer.isAnyModalOpen());
    sessionSwitcher.setBottomRetracted(true, { immediate: true });
  }
  syncCollapsibleToolbar();
  win.addEventListener('keydown', onKeyDown, true);
  connectSidecarEvents();

  win[DOM_IDS.globalKey] = api;
  return api;
}

function loadInitialConfig(win, initial) {
  if (initial && typeof initial === 'object') {
    return sanitizeConfig(initial);
  }
  try {
    const raw = win.localStorage?.getItem(STORAGE_KEY);
    if (raw) return sanitizeConfig(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return sanitizeConfig(DEFAULT_CONFIG);
}

  window.__agyLiquidGlassBoot = bootLiquidGlassRuntime;
})();

if (typeof window.__agyLiquidGlassBoot === 'function') { window.__agyLiquidGlassBoot({}); }
