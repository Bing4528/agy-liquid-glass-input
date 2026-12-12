import { DOM_IDS } from '../shared/schema.mjs';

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
export function computeRunwayFrame({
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

export class CollapsibleToolbarController {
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

export { DOM_IDS };
