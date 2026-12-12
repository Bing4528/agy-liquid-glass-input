// Dynamic Environment Refraction Engine for Apple Liquid Glass Chat Input.
// 1. Procedural curved-meniscus squircle displacement map (SVG <feImage> + <feDisplacementMap>)
// 2. Event-driven 5-point localized behind-composer environment color & luminance sampler
// 3. Self-sleeping rAF dynamic mouse-follow specular sheen controller

import { DOM_IDS } from '../shared/schema.mjs';
import { clamp, parseCssColor, relativeLuminance } from './glass-tokens.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function detectOpticalCapabilities(win = globalThis) {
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
export function generateLiquidDisplacementMap(doc = document, width = 256, height = 96, bevelRatio = 0.16) {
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

export class SvgRefractionFilterHost {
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

export class EnvironmentSampler {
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

export class DynamicLightController {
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
