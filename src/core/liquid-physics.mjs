// Viscoelastic Liquid Glass Drag-Stretch & Rebound Physics Engine.
// Implements:
// 1. Velocity-driven directional elongation along motion axis (faster drag -> stronger stretch)
// 2. Viscoelastic spring-damper follow (fluid lag behind cursor, never rigid 1:1 tracking)
// 3. Natural underdamped elastic rebound when pointer is released (auto-sleeps at 0% CPU)
// 4. Real-time refraction boost callback during active motion & rebound
// 5. Directional edge highlight sweep following pointer position & drag vector

import { clamp } from './glass-tokens.mjs';

/**
 * Pure 1-step spring-damper integration (semi-implicit Euler with clamped dt).
 */
export function stepSpring(cur, vel, target, stiffness = 260, damping = 18, dt = 1 / 60) {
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
export function buildLiquidStretchTransform({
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
export class LiquidDragStretchController {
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
