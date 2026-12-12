// Apple Liquid Glass Draggable Session Switcher (Top Navigation + Bottom Taskbar Dock).
// Built inside isolated Shadow DOM roots sharing computed optical tokens with Liquid Glass Chat Input.
// Implements:
// - Top Bar (Recent + Active conversations, horizontal overflow scroll, live click & drag switch)
// - Bottom Taskbar (Favorites ★ + Recent, custom ordering, drag-to-reorder & drag-to-switch)
// - Draggable Liquid Glass Capsule with viscoelastic follow, velocity stretch, inertia glide,
//   magnetic target snap, adjacent-capsule liquid fusion bridge, directional Fresnel rim light,
//   and scoped SVG displacement refraction without cross-document paint thrash.

import { DOM_IDS } from '../shared/schema.mjs';
import { clamp } from '../core/glass-tokens.mjs';
import { buildLiquidStretchTransform, stepSpring } from '../core/liquid-physics.mjs';
import { computeSwitcherAdaptiveLayout } from '../core/session-manager.mjs';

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
export function computeBottomRunwayFrame({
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

export class SessionSwitcherController {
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
