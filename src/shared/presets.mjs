// Six curated Apple Liquid Glass presets + custom preset helpers.
// Restrained, architectural Apple industrial design — zero neon or gaudy gradients.

import { DEFAULT_CONFIG, deepClone, mergeConfigPatch, sanitizeCustomPreset } from './schema.mjs';

export const BUILTIN_PRESETS = Object.freeze([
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

export function getAllPresets(config = DEFAULT_CONFIG) {
  const custom = Array.isArray(config?.customPresets) ? config.customPresets : [];
  return [...BUILTIN_PRESETS, ...custom];
}

export function findPresetById(presetId, config = DEFAULT_CONFIG) {
  const id = String(presetId || '').trim();
  if (!id) return null;
  return getAllPresets(config).find((p) => p.id === id) || null;
}

export function applyPresetToConfig(config, presetId) {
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

export function createCustomPresetFromConfig(config, { name, description = '', id = '' } = {}) {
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
