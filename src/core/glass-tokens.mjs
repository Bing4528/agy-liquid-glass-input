// Pure optical token calculator for Apple Liquid Glass (Plan A / Glassflow UI).
// Restrained neutral Apple industrial palette — zero neon, full responsive dynamic range on every parameter.

import { DOM_IDS, sanitizeConfig } from '../shared/schema.mjs';

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function relativeLuminance(r, g, b) {
  const toLin = (c) => {
    const s = clamp(c, 0, 255) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function mixRgb(a, b, t) {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

export function rgbaStr(rgb, alpha) {
  const a = clamp(Number(alpha) || 0, 0, 1);
  return `rgba(${Math.round(rgb[0])}, ${Math.round(rgb[1])}, ${Math.round(rgb[2])}, ${a.toFixed(3)})`;
}

export function parseCssColor(str) {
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

export function resolveEffectivePerf(config, capabilities = {}) {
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

export function resolveEffectiveTheme(config, envSample = {}) {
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

export function computeGlassTokens(rawConfig, rawEnv = {}, capabilities = {}) {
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
