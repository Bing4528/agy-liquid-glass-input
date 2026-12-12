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

export class GlobalGlassEnhancer {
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
