// Single-source-of-truth configuration schema, constants, and sanitizer
// for agy-liquid-glass-input (zero external dependencies, browser & Node compatible).

export const PLUGIN_ID = 'agy-liquid-glass-input';
export const PLUGIN_NAME = 'Liquid Glass UI';
export const PLUGIN_VERSION = '2.0.0';
export const SIDECAR_ID = 'liquid_glass_studio';
export const SIDECAR_URI = `sidecar://${PLUGIN_ID}/${SIDECAR_ID}/`;
export const DEFAULT_DEBUG_PORT = 9339;
export const SCHEMA_VERSION = 1;

export const DOM_IDS = Object.freeze({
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

export const PERFORMANCE_MODES = Object.freeze(['quality', 'balanced', 'performance']);
export const THEME_MODES = Object.freeze(['auto', 'light', 'dark']);
export const REDUCED_MOTION_MODES = Object.freeze(['auto', 'on', 'off']);
export const DOCK_CORNERS = Object.freeze(['bottom-right', 'bottom-left', 'top-right', 'top-left']);

export const PARAM_BOUNDS = Object.freeze({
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

export const DEFAULT_CONFIG = Object.freeze({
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

export function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function clampBound(key, val, fallback) {
  const bounds = PARAM_BOUNDS[key];
  if (!bounds) return fallback;
  return clampNum(val, bounds[0], bounds[1], fallback);
}

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function sanitizeMaterial(raw = {}, base = DEFAULT_CONFIG.material) {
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

export function sanitizeRefraction(raw = {}, base = DEFAULT_CONFIG.refraction) {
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

export function sanitizeSizing(raw = {}, base = DEFAULT_CONFIG.sizing) {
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

export function sanitizeAnimation(raw = {}, base = DEFAULT_CONFIG.animation) {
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

export function sanitizeControlCenter(raw = {}, base = DEFAULT_CONFIG.controlCenter) {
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

export function sanitizeSidebar(raw = {}, base = DEFAULT_CONFIG.sidebar) {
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

export function sanitizeSessionSwitcher(raw = {}, base = DEFAULT_CONFIG.sessionSwitcher) {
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

export function sanitizeCollapsibleToolbar(raw = {}, base = DEFAULT_CONFIG.collapsibleToolbar) {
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

export function sanitizeGlobalSurfaces(raw = {}, base = DEFAULT_CONFIG.globalSurfaces) {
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

export function sanitizeCustomPreset(raw) {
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

export function sanitizeConfig(raw = {}, existing = DEFAULT_CONFIG) {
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

export function mergeConfigPatch(current, patch) {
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
