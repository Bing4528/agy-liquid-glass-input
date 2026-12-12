// Antigravity Settings Modal — Unified 3-Tier Liquid Glass & Animation Controller.
// Zero React reparenting, zero native feature loss:
// 1. Mounts pointer-follow specular light & Fresnel rim layers on `.settings-modal-container` (Tier 1).
// 2. Mounts a draggable vertical NativeLiquidLensTrack across the Settings sidebar navigation list.
// 3. Mounts spring-sliding glass pills inside `[data-slot="toggle-group"]` segmented controls.
// 4. Plays restrained Apple-curve pane glide & staggered card cascade animations on tab switch.
// 5. Cleans up with zero DOM/observer residue when Settings closes or plugin is disabled.

import { DynamicLightController } from '../core/refraction-engine.mjs';
import { NativeLiquidLensTrack } from '../core/native-liquid-lens.mjs';
import { buildSettingsLiquidGlassCss } from '../core/glass-styles.mjs';

const STG_OWN_ATTR = 'data-agy-lgc-own';
const STG_OPEN_ATTR = 'data-agy-lgc-settings-open';
const STG_STYLE_ID = 'agy-lgc-settings-style';
const STG_NAV_BTN_SEL = 'button[data-testid^="settings-nav-item-"], button[id^="ag-cm-host-settings-"]';

/**
 * Install per-element idempotent DOM mutation guards on Settings sidebar nodes so
 * host-patch `setAttribute` / `label.textContent` writes with unchanged values emit
 * ZERO redundant `MutationRecord`s (eliminates the 4,600-mutation/tab-switch feedback storm!).
 */
export function installSettingsIdempotentDomGuard(el) {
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
export function installHostSettingsNavAlignMemoizer(win = typeof window !== 'undefined' ? window : null) {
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

export function stgIsActiveNavButton(el) {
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

export function stgIsActiveToggleButton(el) {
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
export function stgIsModalActuallyOpen(modalEl, win = window) {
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

export class SettingsGlassController {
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
