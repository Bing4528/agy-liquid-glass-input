// Reusable Apple Liquid Glass Draggable Capsule Lens Engine for Native Antigravity Controls.
// Brings the exact bottom-bar fluid draggable lens experience directly onto:
// 1. Left Sidebar Task List (axis: 'vertical') — grab & slide the active glass capsule up/down
//    across tasks with elastic follow, directional velocity stretch, inertia glide, magnetic snap,
//    adjacent liquid fusion bridge, dynamic Fresnel rim highlight, and real native session switching.
// 2. Top-Left Menu Bar Capsule (axis: 'horizontal') — glide the inner Liquid Glass capsule across
//    Antigravity / 工作区 / 视图 / 窗口 with smooth width morphing, velocity stretch, magnetic snap,
//    adjacent fusion bridge, subtle outer pill viscoelastic follow, and release-to-open native menu.

import { clamp } from './glass-tokens.mjs';
import { buildLiquidStretchTransform, stepSpring } from './liquid-physics.mjs';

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
export function resolveClosestSlot(slots = [], axis = 'vertical', coord = 0) {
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

export class NativeLiquidLensTrack {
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
