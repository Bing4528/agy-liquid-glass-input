// Global Chat Composer Adapter & Lifecycle Manager for Antigravity (PART 02 & PART 10).
// Targets `.surface-composer-card` directly in Antigravity 2.x, upgrades the bottom dock
// into a true floating glass overlay over `[data-testid="conversation-view"]`, unlocks the
// 768px width wrapper so maxWidth/minWidth work freely, and tears down with zero residue.

import { DOM_IDS } from '../shared/schema.mjs';
import { COMPOSER_SELECTORS, SIDEBAR_SELECTORS, joinSelectors } from '../shared/host-selectors.mjs';
import { computeGlassTokens } from '../core/glass-tokens.mjs';
import { buildHostLiquidGlassCss } from '../core/glass-styles.mjs';
import {
  DynamicLightController,
  EnvironmentSampler,
  SvgRefractionFilterHost,
  detectOpticalCapabilities,
} from '../core/refraction-engine.mjs';
import { LiquidDragStretchController } from '../core/liquid-physics.mjs';
import { NativeLiquidLensTrack } from '../core/native-liquid-lens.mjs';
import { AdaptiveSizingController } from '../core/sizing-engine.mjs';
import { SessionBridge } from '../core/session-manager.mjs';
import { ComposerTextAwareController } from '../core/text-under-detector.mjs';
import { SettingsGlassController } from '../ui/settings-glass.mjs';

const PRIMARY_CARD_SEL = joinSelectors(COMPOSER_SELECTORS.primaryCard);
const CONTAINER_SEL = joinSelectors(COMPOSER_SELECTORS.container);
const SHELL_WRAP_SEL = joinSelectors(COMPOSER_SELECTORS.shellWrappers);
const EDITOR_SEL = joinSelectors(COMPOSER_SELECTORS.editor);
const FOOTER_SEL = joinSelectors(COMPOSER_SELECTORS.footer);
const SEND_SEL = joinSelectors(COMPOSER_SELECTORS.sendButton);
const ATTACH_SEL = joinSelectors(COMPOSER_SELECTORS.attachButton);
const SCROLL_SEL = joinSelectors(COMPOSER_SELECTORS.scrollViewport);
const COLUMN_SEL = joinSelectors(COMPOSER_SELECTORS.chatColumn);
const EXCLUDE_SEL = joinSelectors(COMPOSER_SELECTORS.excludeAncestors);
const SB_PANEL_SEL = joinSelectors(SIDEBAR_SELECTORS.panel);
const SB_NAV_SEL = joinSelectors(SIDEBAR_SELECTORS.navContainer);
const SB_LIST_SEL = joinSelectors(SIDEBAR_SELECTORS.convList);

function safeQueryAll(root, selector) {
  if (!root || !selector) return [];
  try {
    return Array.from(root.querySelectorAll(selector));
  } catch {
    return [];
  }
}

function safeClosest(el, selector) {
  if (!el || !selector || typeof el.closest !== 'function') return null;
  try {
    return el.closest(selector);
  } catch {
    return null;
  }
}

function isExcluded(el) {
  if (!el || !EXCLUDE_SEL) return false;
  return Boolean(safeClosest(el, EXCLUDE_SEL));
}

function isVisibleElement(el) {
  if (!el || !el.isConnected) return false;
  const rect = el.getBoundingClientRect();
  return rect.width >= 120 && rect.height >= 28;
}

/**
 * Resolve canonical visual composer cards in the document.
 * Always prefers `.surface-composer-card` over outer structural wrappers like `[data-testid="agent-input-box"]`
 * so Antigravity's inner card background is replaced cleanly by Liquid Glass rather than covering it!
 */
export function discoverComposers(doc = document) {
  const primaryCards = safeQueryAll(doc, PRIMARY_CARD_SEL).filter(
    (el) => !isExcluded(el) && Boolean(el.querySelector(EDITOR_SEL)),
  );
  if (primaryCards.length > 0) {
    return primaryCards;
  }

  const rawMatches = safeQueryAll(doc, CONTAINER_SEL).filter((el) => !isExcluded(el));
  const withEditors = rawMatches.filter((el) => Boolean(el.querySelector(EDITOR_SEL)));

  const canonical = [];
  for (const el of withEditors) {
    // Prefer the innermost dedicated card if an outer wrapper contains another matched card
    const hasInnerCard = withEditors.some((other) => other !== el && el.contains(other));
    if (!hasInnerCard) {
      canonical.push(el);
    }
  }

  if (canonical.length === 0) {
    const editors = safeQueryAll(doc, EDITOR_SEL).filter((ed) => !isExcluded(ed) && isVisibleElement(ed));
    for (const ed of editors) {
      const card = ed.closest('form') || ed.parentElement;
      if (card && !isExcluded(card) && !canonical.includes(card) && card.querySelector('button')) {
        canonical.push(card);
      }
    }
  }

  return canonical;
}

export class ComposerAdapter {
  constructor({ win = window, doc = document, onTelemetry = null, onSettingsOpenChange = null, onLayoutChange = null } = {}) {
    this.win = win;
    this.doc = doc;
    this.onTelemetry = onTelemetry;
    this.onSettingsOpenChange = onSettingsOpenChange;
    this.onLayoutChange = onLayoutChange;
    this.config = null;
    this.capabilities = detectOpticalCapabilities(win);

    this.svgHost = new SvgRefractionFilterHost(doc);
    this.envSampler = new EnvironmentSampler(win, doc);
    this.sessionBridge = new SessionBridge({ win, doc });
    this.settingsCtrl = new SettingsGlassController({
      win,
      doc,
      isReducedMotion: () => this.isReducedMotion(),
      onMotion: (key, level) => this._handleDragRefraction(key, level),
      onOpenChange: (isOpen) => {
        // Pause expensive 2400-node composer text-underneath scans while Settings modal covers the viewport!
        for (const inst of this.instances.values()) {
          inst.textAwareCtrl?.setPaused(isOpen);
        }
        if (typeof this.onSettingsOpenChange === 'function') {
          this.onSettingsOpenChange(isOpen);
        }
      },
    });

    this.instances = new Map();
    this.sidebarInstances = new Map();
    this.dragControllers = new Map();
    this._appliedRootVars = new Map();
    this._appliedRootAttrs = new Map();
    this._liveScrubPendingVars = new Map();
    this._liveScrubScopedMap = new Map();
    this._rootVarFlushTimer = 0;
    this._appliedTopbarKey = '';
    this._appliedOutlineKey = '';
    this._layoutSyncRaf = 0;
    this._menubarPill = null;
    this._menubarLens = null;
    this._menubarPopupObs = null;
    this._menubarObserver = null;
    this._baseRefractScale = 0;
    this._scrollBindings = new Map();

    this._bodyObserver = null;
    this._themeObserver = null;
    this._rescanTimer = 0;
    this._sampleTimer = 0;
    this._lastSampleTs = 0;
    this._internalMutation = false;
    this._lastTelemetry = {
      composerCount: 0,
      theme: 'dark',
      perfTier: 'quality',
      svgRefraction: false,
      envAvgRgb: [22, 23, 27],
      envLuma: 0.08,
      envSource: 'default',
    };
  }

  start(config) {
    this.config = config;
    this._ensureStyleSheet();
    this._startObservers();
    this.applyConfig(config);
  }

  _ensureStyleSheet() {
    if (!this.doc?.head) return;
    let style = this.doc.getElementById(DOM_IDS.styleTag);
    if (!style) {
      this._internalMutation = true;
      style = this.doc.createElement('style');
      style.id = DOM_IDS.styleTag;
      // Exclude 36KB Settings Modal CSS while Settings is closed (lazy-mounted on-demand by SettingsGlassController!)
      style.textContent = buildHostLiquidGlassCss({ includeSettings: false });
      this.doc.head.appendChild(style);
      this._internalMutation = false;
    }
  }

  _startObservers() {
    if (this._bodyObserver || typeof this.win.MutationObserver !== 'function') return;

    this._bodyObserver = new this.win.MutationObserver((mutations) => {
      if (this._internalMutation || !this.config?.enabled) return;
      let relevant = false;
      let sawSettingsOnly = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type !== 'childList') continue;
        const target = m.target;
        if (
          target?.id === DOM_IDS.controlCenterHost ||
          target?.id === DOM_IDS.svgHost ||
          target?.classList?.contains('agy-lgc-menubar-pill') ||
          target?.classList?.contains('agy-lgc-rim-layer') ||
          target?.classList?.contains('agy-lgc-light-layer') ||
          target?.hasAttribute?.('data-agy-lgc-ctb-own') ||
          target?.hasAttribute?.('data-agy-lgc-own')
        ) {
          continue;
        }
        // Skip internal mutations inside an already-attached Settings modal (handled by SettingsGlassController!)
        if (this.settingsCtrl?.modalEl?.isConnected && this.settingsCtrl.modalEl.contains(target)) {
          continue;
        }
        let sawSettings = false;
        for (let j = 0; j < m.addedNodes.length; j++) {
          const n = m.addedNodes[j];
          if (n.nodeType === 1 && !n.hasAttribute?.('data-agy-lgc-ctb-own') && !n.hasAttribute?.('data-agy-lgc-own')) {
            if (n.classList?.contains('settings-modal-container') || n.querySelector?.('.settings-modal-container')) {
              sawSettings = true;
              sawSettingsOnly = true;
              break;
            }
            relevant = true;
            break;
          }
        }
        if (sawSettings) {
          this._syncSettingsModal();
          continue;
        }
        if (!relevant) {
          for (let j = 0; j < m.removedNodes.length; j++) {
            const n = m.removedNodes[j];
            if (n.nodeType === 1 && !n.hasAttribute?.('data-agy-lgc-ctb-own') && !n.hasAttribute?.('data-agy-lgc-own')) {
              if (n.classList?.contains('settings-modal-container') || n.querySelector?.('.settings-modal-container')) {
                this._syncSettingsModal();
                sawSettingsOnly = true;
                break;
              }
              relevant = true;
              break;
            }
          }
        }
        if (relevant) break;
      }
      if (relevant && !sawSettingsOnly && !this.settingsCtrl?.modalEl?.isConnected) {
        this._scheduleRescan();
      }
    });

    if (this.doc.body) {
      this._bodyObserver.observe(this.doc.body, { childList: true, subtree: true });
    }

    this._themeObserver = new this.win.MutationObserver(() => {
      if (this._internalMutation || !this.config?.enabled) return;
      // Only trigger full token recompute when the detected light/dark theme actually changes!
      // Ignore unrelated class/style churn from wallpaper or third-party skins during conversation switches.
      const firstInst = this.instances.values().next().value || null;
      const nextTheme = this.envSampler.detectHostTheme(firstInst?.composerEl);
      if (this._lastComputed?.theme && nextTheme === this._lastComputed.theme) return;
      this.envSampler.invalidateCache();
      this._scheduleEnvSample(true);
    });
    const themeAttrs = ['class', 'data-ag-cs-theme', 'data-agy-theme', 'data-theme'];
    if (this.doc.documentElement) {
      this._themeObserver.observe(this.doc.documentElement, { attributes: true, attributeFilter: themeAttrs });
    }
    if (this.doc.body) {
      this._themeObserver.observe(this.doc.body, { attributes: true, attributeFilter: themeAttrs });
    }
  }

  _scheduleRescan() {
    if (this._rescanTimer) return;
    this._rescanTimer = this.win.setTimeout(() => {
      this._rescanTimer = 0;
      this.scanAndAttach();
    }, 110);
  }

  _scheduleEnvSample(immediate = false) {
    if (!this.config?.enabled) return;
    const throttleMs = this._lastTelemetry.perfTier === 'performance' ? 450 : this._lastTelemetry.perfTier === 'balanced' ? 240 : 140;
    const now = Date.now();
    if (immediate && now - this._lastSampleTs >= throttleMs) {
      this.refreshEnvironmentAndTokens();
      return;
    }
    if (this._sampleTimer) return;
    this._sampleTimer = this.win.setTimeout(() => {
      this._sampleTimer = 0;
      this.refreshEnvironmentAndTokens();
    }, immediate ? 40 : throttleMs);
  }

  _scheduleScrollEnvSample() {
    if (!this.config?.enabled || !this.config?.refraction?.environmentAware) return;
    if (this._sampleTimer || this._scrollSampleTimer) return;
    const throttleMs = this._lastTelemetry.perfTier === 'performance' ? 450 : this._lastTelemetry.perfTier === 'balanced' ? 240 : 160;
    this._scrollSampleTimer = this.win.setTimeout(() => {
      this._scrollSampleTimer = 0;
      this.refreshEnvironmentAndTokens({
        skipSessionScan: true,
        skipTextUnder: true,
        skipSidebarSync: true,
        liveScrub: true,
      });
    }, throttleMs);
  }

  _mountOpticalLayers(composerEl) {
    this._internalMutation = true;
    // Remove legacy .agy-lgc-refract-backdrop if present from earlier version
    const oldBackdrop = composerEl.querySelector(':scope > .agy-lgc-refract-backdrop');
    if (oldBackdrop) oldBackdrop.remove();

    const layers = [];
    const specs = ['agy-lgc-light-layer', 'agy-lgc-rim-layer'];
    for (const cls of specs) {
      let layer = composerEl.querySelector(`:scope > .${cls}`);
      if (!layer) {
        layer = this.doc.createElement('div');
        layer.className = cls;
        layer.setAttribute('aria-hidden', 'true');
        layer.setAttribute('data-agy-lgc-layer', cls);
        composerEl.insertBefore(layer, composerEl.firstChild);
      }
      layers.push(layer);
    }
    this._internalMutation = false;
    return layers;
  }

  /**
   * Tag outer Antigravity wrappers so:
   * 1. Intermediate shell borders/fills (`#antigravity.agentSidePanelInputBox`, `[data-testid="agent-input-box"]`) become transparent.
   * 2. Hardcoded `max-width: 768px` ancestors expand/shrink smoothly with `--lgc-max-width`.
   * 3. Non-floating bottom flex dock inside `[data-testid="conversation-view"]` floats cleanly over the scroll stream!
   */
  _tagHostHierarchy(composerEl) {
    const shellWraps = [];
    const widthHosts = [];
    let dockEl = null;
    let scrollPadEl = null;

    const convView = safeClosest(composerEl, '[data-testid="conversation-view"]');
    let cur = composerEl.parentElement;
    for (let i = 0; i < 10 && cur && cur !== this.doc.body; i++) {
      if (SHELL_WRAP_SEL && cur.matches?.(SHELL_WRAP_SEL)) {
        cur.setAttribute('data-agy-lgc-shell-wrap', '1');
        shellWraps.push(cur);
      }
      try {
        const cs = this.win.getComputedStyle(cur);
        if (cs.maxWidth && cs.maxWidth !== 'none' && cs.maxWidth.endsWith('px')) {
          cur.setAttribute('data-agy-lgc-width-host', '1');
          widthHosts.push(cur);
        }
      } catch {
        /* ignore */
      }
      if (convView && cur.parentElement === convView) {
        try {
          const pos = this.win.getComputedStyle(cur).position;
          if ((pos !== 'absolute' && pos !== 'fixed') || cur.getAttribute('data-agy-lgc-dock') === '1') {
            cur.setAttribute('data-agy-lgc-dock', '1');
            dockEl = cur;
          }
        } catch {
          /* ignore */
        }
        break;
      }
      cur = cur.parentElement;
    }

    if (convView && dockEl) {
      const scroller = this._findConversationScroller(convView, composerEl, dockEl);
      const innerContent = scroller?.firstElementChild || scroller;
      if (
        innerContent &&
        !composerEl.contains(innerContent) &&
        !innerContent.contains(composerEl) &&
        !dockEl.contains(innerContent) &&
        !innerContent.hasAttribute('contenteditable') &&
        innerContent.tagName !== 'TEXTAREA'
      ) {
        innerContent.setAttribute('data-agy-lgc-scroll-pad', '1');
        innerContent.style.setProperty(
          'padding-bottom',
          'calc(var(--lgc-composer-live-h, 108px) + var(--lgc-bottom-offset, 18px) + var(--lgc-sw-reserve-h, 0px) + 56px)',
          'important',
        );
        scrollPadEl = innerContent;
      }
    }

    // Defensive cleanup: ensure no editor or descendant inside composer/dock ever retains stale scroll-pad styles
    for (const bad of safeQueryAll(composerEl, '[data-agy-lgc-scroll-pad], [data-agy-lgc-editor="1"], [contenteditable="true"], textarea')) {
      if (bad.hasAttribute('data-agy-lgc-scroll-pad')) bad.removeAttribute('data-agy-lgc-scroll-pad');
      if (bad.style.paddingBottom && bad.style.paddingBottom.includes('--lgc-composer-live-h')) {
        bad.style.removeProperty('padding-bottom');
      }
    }

    return { shellWraps, widthHosts, dockEl, scrollPadEl, convView };
  }

  /**
   * Locate the real conversation message scroll viewport, strictly excluding any
   * `.overflow-y-auto` wrapper inside the composer card or bottom dock (e.g. on empty/new chats).
   */
  _findConversationScroller(scopeEl, composerEl, dockEl = null) {
    const root = scopeEl || this.doc;
    if (!root) return null;
    const candidates = safeQueryAll(root, SCROLL_SEL);
    for (const el of candidates) {
      if (!el || !el.isConnected) continue;
      if (composerEl && (el === composerEl || composerEl.contains(el) || el.contains(composerEl))) continue;
      if (dockEl && (el === dockEl || dockEl.contains(el))) continue;
      if (el.hasAttribute('contenteditable') || el.tagName === 'TEXTAREA') continue;
      return el;
    }
    return null;
  }

  _attachComposer(composerEl) {
    if (this.instances.has(composerEl)) return this.instances.get(composerEl);

    const editorEl = composerEl.querySelector(EDITOR_SEL);
    const footerEl = composerEl.querySelector(FOOTER_SEL);

    this._internalMutation = true;
    const hierarchy = this._tagHostHierarchy(composerEl);
    const columnEl = hierarchy.convView || safeClosest(composerEl.parentElement, COLUMN_SEL) || composerEl.parentElement;

    composerEl.setAttribute(DOM_IDS.attrComposer, '1');
    if (editorEl) editorEl.setAttribute(DOM_IDS.attrEditor, '1');
    if (footerEl) footerEl.setAttribute(DOM_IDS.attrFooter, '1');

    const sendBtns = safeQueryAll(composerEl, SEND_SEL);
    for (const btn of sendBtns) btn.setAttribute(DOM_IDS.attrSendBtn, '1');

    const attachBtns = safeQueryAll(composerEl, ATTACH_SEL).filter((b) => !sendBtns.includes(b));
    for (const btn of attachBtns) btn.setAttribute(DOM_IDS.attrAttachBtn, '1');

    const layers = this._mountOpticalLayers(composerEl);
    this._internalMutation = false;

    const sizingCtrl = new AdaptiveSizingController({
      composerEl,
      editorEl,
      footerEl,
      columnEl,
      win: this.win,
      doc: this.doc,
    });

    const lightCtrl = new DynamicLightController(composerEl, this.win);
    if (layers[0]) lightCtrl.setLightTarget(layers[0]);

    const scrollEl =
      this._findConversationScroller(columnEl, composerEl, hierarchy.dockEl) ||
      this._findConversationScroller(this.doc, composerEl, hierarchy.dockEl);
    if (scrollEl && !this._scrollBindings.has(scrollEl)) {
      const onScroll = () => this._scheduleScrollEnvSample();
      scrollEl.addEventListener('scroll', onScroll, { passive: true });
      this._scrollBindings.set(scrollEl, onScroll);
    }

    const inst = {
      composerEl,
      editorEl,
      footerEl,
      columnEl,
      scrollEl,
      sendBtns,
      attachBtns,
      layers,
      hierarchy,
      sizingCtrl,
      lightCtrl,
      textAwareCtrl: null,
      _normalBackdrop: '',
      _normalBg: '',
    };

    inst.textAwareCtrl = new ComposerTextAwareController({
      composerEl,
      editorEl,
      scrollEl,
      win: this.win,
      doc: this.doc,
      onChange: (active) => this._applyComposerClearState(inst, active),
      isQuietWindow: () => performance.now() < (this._switchQuietUntil || 0),
    });

    this.instances.set(composerEl, inst);
    if (this.config) {
      sizingCtrl.updateConfig(this.config);
      inst.textAwareCtrl.setEnabled(this.config.material?.smartTextTransparency !== false);
    }
    return inst;
  }

  _applyComposerClearState(inst, isTextUnder) {
    if (!inst?.composerEl || !inst.composerEl.isConnected) return;
    const nextAttr = isTextUnder ? '1' : '0';
    const nextBd = isTextUnder ? 'blur(0px) saturate(100%)' : inst._normalBackdrop;
    const nextBg = isTextUnder
      ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(20, 21, 25, 0.02) 100%)'
      : inst._normalBg;
    if (inst._appliedClearAttr === nextAttr && inst._appliedBd === nextBd && inst._appliedBg === nextBg) return;
    inst._appliedClearAttr = nextAttr;
    inst._appliedBd = nextBd;
    inst._appliedBg = nextBg;
    this._internalMutation = true;
    inst.composerEl.setAttribute(DOM_IDS.attrTextUnder, nextAttr);
    if (nextBd) {
      inst.composerEl.style.setProperty('backdrop-filter', nextBd, 'important');
      inst.composerEl.style.setProperty('-webkit-backdrop-filter', nextBd, 'important');
    }
    if (nextBg) {
      inst.composerEl.style.setProperty('background-image', nextBg, 'important');
    }
    this._internalMutation = false;
  }

  _detachComposer(composerEl, { keepRootVars = false } = {}) {
    const inst = this.instances.get(composerEl);
    if (!inst) return;
    inst.textAwareCtrl?.destroy();
    inst.sizingCtrl.destroy({ keepRootVars });
    inst.lightCtrl.destroy();

    this._internalMutation = true;
    inst.composerEl.removeAttribute(DOM_IDS.attrTextUnder);
    inst.composerEl.style.removeProperty('backdrop-filter');
    inst.composerEl.style.removeProperty('-webkit-backdrop-filter');
    inst.composerEl.style.removeProperty('background-color');
    inst.composerEl.style.removeProperty('background-image');
    inst.composerEl.style.removeProperty('border-radius');
    inst.composerEl.style.removeProperty('box-shadow');
    inst.composerEl.style.removeProperty('border');
    composerEl.removeAttribute(DOM_IDS.attrComposer);
    if (inst.editorEl) inst.editorEl.removeAttribute(DOM_IDS.attrEditor);
    if (inst.footerEl) inst.footerEl.removeAttribute(DOM_IDS.attrFooter);
    for (const b of inst.sendBtns) b.removeAttribute(DOM_IDS.attrSendBtn);
    for (const b of inst.attachBtns) b.removeAttribute(DOM_IDS.attrAttachBtn);
    for (const w of inst.hierarchy.shellWraps) w.removeAttribute('data-agy-lgc-shell-wrap');
    for (const w of inst.hierarchy.widthHosts) w.removeAttribute('data-agy-lgc-width-host');
    if (inst.hierarchy.dockEl) inst.hierarchy.dockEl.removeAttribute('data-agy-lgc-dock');
    if (inst.hierarchy.scrollPadEl) {
      inst.hierarchy.scrollPadEl.removeAttribute('data-agy-lgc-scroll-pad');
      inst.hierarchy.scrollPadEl.style.removeProperty('padding-bottom');
    }
    for (const layer of inst.layers) {
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    }
    this._internalMutation = false;
    this.instances.delete(composerEl);
  }

  scanAndAttach() {
    if (!this.config?.enabled) {
      this._detachAllComposers();
      this._detachAllSidebars();
      return;
    }

    for (const [el] of this.instances) {
      if (!el.isConnected) {
        this._detachComposer(el, { keepRootVars: true });
      }
    }

    for (const [el] of this.sidebarInstances) {
      if (!el.isConnected) {
        this._detachSidebar(el);
      }
    }

    for (const [scrollEl, fn] of this._scrollBindings) {
      if (!scrollEl.isConnected) {
        scrollEl.removeEventListener('scroll', fn);
        this._scrollBindings.delete(scrollEl);
      }
    }

    const found = discoverComposers(this.doc);
    let added = false;
    for (const el of found) {
      if (!this.instances.has(el)) {
        this._attachComposer(el);
        added = true;
      }
    }

    // Left Sidebar Unified Liquid Glass Attachment (skip 40+ isVisibleElement rect reads when already attached!)
    if (this.config.sidebar?.enabled !== false) {
      if (this.sidebarInstances.size === 0) {
        const sbPanels = safeQueryAll(this.doc, SB_PANEL_SEL).filter(
          (el) => !isExcluded(el) && isVisibleElement(el) && (el.querySelector(SB_NAV_SEL) || el.querySelector(SB_LIST_SEL)),
        );
        for (const panelEl of sbPanels) {
          const hasOuterPanel = sbPanels.some((other) => other !== panelEl && panelEl.contains(other));
          if (!hasOuterPanel && !this.sidebarInstances.has(panelEl)) {
            this._attachSidebar(panelEl);
            added = true;
          }
        }
      }
    } else {
      this._detachAllSidebars();
    }

    if (this.config.sidebar?.enabled !== false) {
      if (!this._menubarPill?.isConnected || !this._menubarLens || !this._menubarSlots?.length) {
        this._ensureMenubarPill();
      }
      this._syncSidebarDragControllers();
    } else {
      this._detachMenubarPill();
      this._detachAllDragItems();
    }

    if (!this._sbTopbarEl?.isConnected || !this._sbTopbarResizeObs) {
      this._ensureSidebarTopbarAlignment();
    }
    if (!this._outlineBtnEl?.isConnected || !this._outlineResizeObs || (this._convNavWrapEl && !this._convNavWrapEl.isConnected)) {
      this._ensureOutlineTriggerPosition();
    }
    if (!this._navToolbarEl?.isConnected || !this._navHeaderEl?.isConnected) {
      this._ensureTopNavigationBar();
    }
    this._syncSettingsModal();

    // Re-sync dynamically mounted footer buttons & heal stale scrollEl/editorEl after conversation switches!
    const settingsOpen = Boolean(this.settingsCtrl?.modalEl?.isConnected);
    let scrollRebound = false;
    for (const inst of this.instances.values()) {
      const currentSend = safeQueryAll(inst.composerEl, SEND_SEL);
      for (const b of currentSend) {
        if (!b.hasAttribute(DOM_IDS.attrSendBtn)) {
          b.setAttribute(DOM_IDS.attrSendBtn, '1');
          inst.sendBtns.push(b);
        }
      }
      if (inst.textAwareCtrl) {
        // Defensive unpause so text-under detection can never stay stuck paused after Settings closes
        if (!settingsOpen && inst.textAwareCtrl.paused) {
          inst.textAwareCtrl.setPaused(false);
        }
        // Rebind editorEl if React replaced the contenteditable node on conversation switch
        if (!inst.editorEl || !inst.editorEl.isConnected) {
          const nextEd = inst.composerEl.querySelector?.(EDITOR_SEL) || null;
          if (nextEd && nextEd !== inst.editorEl) {
            inst.editorEl = nextEd;
            nextEd.setAttribute(DOM_IDS.attrEditor, '1');
            inst.textAwareCtrl.setEditorEl(nextEd);
          }
        }
        // Rebind scrollEl if React mounted a new conversation viewport while reusing the composer card
        const nextScrollEl =
          this._findConversationScroller(inst.columnEl, inst.composerEl, inst.hierarchy?.dockEl) ||
          this._findConversationScroller(this.doc, inst.composerEl, inst.hierarchy?.dockEl);
        if (nextScrollEl && nextScrollEl !== inst.scrollEl) {
          inst.scrollEl = nextScrollEl;
          inst.textAwareCtrl.setScrollEl(nextScrollEl);
          scrollRebound = true;
        }
      }
    }

    if (!this._lastComputed) {
      this.refreshEnvironmentAndTokens();
    } else if (added) {
      // Fast-apply cached optical tokens directly to newly mounted composer/sidebar (0 <html> writes, 0 GPU readbacks!)
      this._fastApplyCachedOptics();
      if (!settingsOpen) this._scheduleDeferredSwitchSync(260);
    } else if (!settingsOpen) {
      this._scheduleDeferredSwitchSync(scrollRebound ? 240 : 180);
    }
  }

  _fastApplyCachedOptics() {
    const computed = this._lastComputed;
    if (!computed) return;
    const normalBackdrop = computed.vars['--lgc-g1-backdrop'];
    const normalBg = `${computed.vars['--lgc-g1-bg']}, linear-gradient(90deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.instances.values()) {
      inst.lightCtrl.setEnabled(computed.perf.enableMouseLight);
      inst._normalBackdrop = normalBackdrop;
      inst._normalBg = normalBg;
      if (inst.composerEl.style.backgroundColor !== 'transparent') {
        inst.composerEl.style.setProperty('background-color', 'transparent', 'important');
      }
      this._applyComposerClearState(inst, Boolean(inst.textAwareCtrl?.active));
      const isMulti = inst.composerEl.getAttribute(DOM_IDS.attrMultiline) === '1';
      const nextRadius = isMulti ? computed.vars['--lgc-radius-expanded'] : computed.vars['--lgc-radius'];
      if (inst._appliedRadius !== nextRadius) {
        inst._appliedRadius = nextRadius;
        inst.composerEl.style.setProperty('border-radius', nextRadius, 'important');
      }
    }
    const swCfg = this.config?.sessionSwitcher || {};
    const sbDragEnabled =
      this.config?.sidebar?.enabled !== false &&
      this.config?.sidebar?.dragStretchEnabled !== false &&
      !computed.perf.reduceMotion;
    const sbDragScale = (this.config?.sidebar?.dragStretchIntensity ?? 115) / 100;
    const sbLensOn = this.config?.sidebar?.enabled !== false && swCfg.sidebarLensEnabled !== false && !computed.perf.reduceMotion;
    const lensPhysics = {
      stretchIntensity: swCfg.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };
    const g2Bd = computed.vars['--lgc-g2-backdrop'];
    const g2Img = `${computed.vars['--lgc-g2-bg']}, linear-gradient(180deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.sidebarInstances.values()) {
      inst.lightCtrl.setOptions({
        enabled: sbDragEnabled,
        intensityScale: sbDragScale,
        baseLightAngle: this.config?.refraction?.highlightAngle ?? 135,
      });
      inst.sidebarLens?.setOptions({ enabled: sbLensOn, physics: lensPhysics });
      if (inst._appliedBd !== g2Bd) {
        inst._appliedBd = g2Bd;
        inst.panelEl.style.setProperty('backdrop-filter', g2Bd, 'important');
        inst.panelEl.style.setProperty('-webkit-backdrop-filter', g2Bd, 'important');
      }
      if (inst.panelEl.style.backgroundColor !== 'transparent') {
        inst.panelEl.style.setProperty('background-color', 'transparent', 'important');
      }
      if (inst._appliedBg !== g2Img) {
        inst._appliedBg = g2Img;
        inst.panelEl.style.setProperty('background-image', g2Img, 'important');
      }
    }
  }

  _scheduleDeferredSwitchSync(delayMs = 160) {
    if (this._switchSyncTimer) this.win.clearTimeout(this._switchSyncTimer);
    this._switchSyncTimer = this.win.setTimeout(() => {
      this._switchSyncTimer = 0;
      if (!this.config?.enabled) return;
      const settingsOpen = Boolean(this.settingsCtrl?.modalEl?.isConnected);
      if (settingsOpen) return;
      for (const inst of this.instances.values()) {
        if (inst.textAwareCtrl && inst.composerEl?.isConnected) {
          inst.textAwareCtrl.setEnabled(this.config.material?.smartTextTransparency !== false);
          const isTextUnder = Boolean(inst.textAwareCtrl.evaluate(true));
          this._applyComposerClearState(inst, isTextUnder);
        }
      }
      const sessions = this.sessionBridge.scanSessions();
      const activeId = sessions.find((s) => s.isSelected || s.isActive)?.id || null;
      if (
        sessions.length !== this._lastTelemetry.sessionCount ||
        activeId !== this._lastActiveSessionId ||
        this.instances.size !== this._lastTelemetry.composerCount
      ) {
        this._lastActiveSessionId = activeId;
        this._emitTelemetry({
          composerCount: this.instances.size,
          sidebarCount: this.sidebarInstances.size,
          sessionCount: sessions.length,
          sessions,
        });
      }
      if (typeof this.onLayoutChange === 'function') this.onLayoutChange();
    }, delayMs);
  }

  _attachSidebar(panelEl) {
    if (this.sidebarInstances.has(panelEl)) return this.sidebarInstances.get(panelEl);
    this._internalMutation = true;

    const splitEl = safeClosest(panelEl, '[data-testid="sidebar-split"]');
    const shellWraps = [];
    let cur = panelEl.parentElement;
    for (let i = 0; i < 5 && cur && cur !== splitEl && cur !== this.doc.body; i++) {
      cur.setAttribute(DOM_IDS.attrSidebarShell, '1');
      shellWraps.push(cur);
      cur = cur.parentElement;
    }

    panelEl.setAttribute(DOM_IDS.attrSidebarPanel, '1');
    const navEl = panelEl.querySelector(SB_NAV_SEL);
    const listEl = panelEl.querySelector(SB_LIST_SEL);
    if (navEl) navEl.setAttribute(DOM_IDS.attrSidebarNav, '1');
    if (listEl) listEl.setAttribute(DOM_IDS.attrSidebarList, '1');

    const layers = this._mountOpticalLayers(panelEl);
    this._internalMutation = false;

    const lightCtrl = new LiquidDragStretchController({
      hitTarget: panelEl,
      visualTargets: [panelEl],
      lightTargets: layers[0] ? [layers[0]] : [panelEl],
      rimTargets: layers[1] ? [layers[1]] : [panelEl],
      win: this.win,
      maxTravel: 16,
      maxStretch: 0.06,
      stretchGain: 0.00014,
      stiffness: 310,
      damping: 21,
      shouldIgnoreStart: (e) =>
        Boolean(
          e.target?.closest?.(
            '[data-agy-lgc-drag-item="1"], [data-testid="conversation-row-sidebar"], .agy-sidebar-row, [data-agy-lgc-sidebar-list="1"]',
          ),
        ) || (e.offsetX !== undefined && e.offsetX > panelEl.clientWidth - 14),
      onMotion: (level) => this._handleDragRefraction('sidebar', level),
    });

    const lensHostEl = listEl || panelEl;
    let sidebarLens = null;
    let rowAttrObs = null;
    if (lensHostEl) {
      this._internalMutation = true;
      sidebarLens = new NativeLiquidLensTrack({
        doc: this.doc,
        win: this.win,
        containerEl: lensHostEl,
        axis: 'vertical',
        useShadowDom: true,
        getItems: () =>
          safeQueryAll(lensHostEl, '[data-testid="conversation-row-sidebar"], .agy-sidebar-row').map((el, i) => ({
            id: el.getAttribute('data-cascade-id') || el.getAttribute('data-conv-id') || `sb-row-${i}`,
            el,
            isActive: el.getAttribute('data-selected') === 'true' || el.classList.contains('active'),
          })),
        shouldIgnoreStart: (e) =>
          Boolean(
            e.target?.closest?.(
              'button[data-testid="conversation-archive-button"], button[data-testid="conversation-kebab"], [data-testid="section-header"], [data-testid="sidebar-add-project-button"], [data-testid="customize-sidebar-button"]',
            ),
          ) || !e.target?.closest?.('[data-testid="conversation-row-sidebar"], .agy-sidebar-row'),
        onActivateItem: (winner) => {
          if (winner?.id) this.switchToSession(winner.id);
        },
        onMotion: (level, isDragging) => this._handleDragRefraction('sidebar-lens', level, isDragging),
      });
      this._internalMutation = false;

      if (typeof this.win.MutationObserver === 'function') {
        let syncRaf = 0;
        let pendingChildList = false;
        rowAttrObs = new this.win.MutationObserver((mutations) => {
          if (this._internalMutation) return;
          let shouldSync = false;
          let sawChildList = false;
          for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.type === 'childList') {
              shouldSync = true;
              sawChildList = true;
              break;
            }
            if (
              m.type === 'attributes' &&
              m.target?.matches?.('[data-testid="conversation-row-sidebar"], .agy-sidebar-row')
            ) {
              shouldSync = true;
            }
          }
          if (!shouldSync) return;
          if (sawChildList) pendingChildList = true;
          else this._switchQuietUntil = performance.now() + 340;
          if (syncRaf) return;
          syncRaf = this.win.requestAnimationFrame(() => {
            syncRaf = 0;
            const needMeasure = pendingChildList;
            pendingChildList = false;
            if (!this._internalMutation) sidebarLens?.syncSlots(false, false, !needMeasure);
          });
        });
        rowAttrObs.observe(lensHostEl, {
          attributes: true,
          attributeFilter: ['data-selected', 'class'],
          childList: true,
          subtree: true,
        });
      }
    }

    const inst = { panelEl, shellWraps, navEl, listEl, layers, lightCtrl, sidebarLens, rowAttrObs };
    this.sidebarInstances.set(panelEl, inst);
    return inst;
  }

  _handleDragRefraction(sourceKey, level, isDragging = true) {
    // Only boost SVG <feDisplacementMap> during active pointer drags; passive click-switch glides keep GPU filter static (0 recompilation!)
    if (!isDragging && level > 0.001) return;
    if (!this._dragMotionLevels) this._dragMotionLevels = new Map();
    if (level <= 0.001) this._dragMotionLevels.delete(sourceKey);
    else this._dragMotionLevels.set(sourceKey, level);

    let peak = 0;
    for (const v of this._dragMotionLevels.values()) {
      if (v > peak) peak = v;
    }

    const boostScale = (this.config?.sidebar?.dragRefractionBoost ?? 120) / 100;
    const effPeak = peak < 0.08 ? 0 : peak;
    const dynamicScale = this._baseRefractScale + effPeak * 26 * boostScale;
    const now = performance.now();
    const prevScale = this._lastDynamicRefractScale ?? this._baseRefractScale;
    if (effPeak > 0 && Math.abs(dynamicScale - prevScale) < 2 && now - (this._lastRefractPushTs || 0) < 55) {
      return;
    }
    if (dynamicScale === prevScale) return;
    this._lastDynamicRefractScale = dynamicScale;
    this._lastRefractPushTs = now;

    const bevel = this._lastBevelRatio || 0.16;
    if (this._baseRefractScale > 0 || effPeak > 0.01) {
      this.svgHost.ensureMounted(dynamicScale, bevel);
    } else {
      this.svgHost.setScale(0);
    }
  }

  _syncSidebarDragControllers() {
    const dragEnabled = this.config?.enabled && this.config?.sidebar?.enabled !== false && this.config?.sidebar?.dragStretchEnabled !== false;
    const intensityScale = (this.config?.sidebar?.dragStretchIntensity ?? 115) / 100;
    const baseAngle = this.config?.refraction?.highlightAngle ?? 135;

    if (!dragEnabled) {
      this._detachAllDragItems();
      return;
    }

    // Prune disconnected items
    for (const [el, ctrl] of this.dragControllers) {
      if (!el.isConnected) {
        ctrl.destroy();
        el.removeAttribute('data-agy-lgc-drag-item');
        this.dragControllers.delete(el);
      }
    }

    const useSidebarLens = this.config?.sessionSwitcher?.sidebarLensEnabled !== false;
    const rowSel = useSidebarLens
      ? '[data-testid="sidebar-navigation-items"] > a, [data-testid="sidebar-navigation-items"] > button, [data-testid="sidebar-navigation-items"] > div > a, [data-testid="sidebar-navigation-items"] > div > button'
      : '[data-testid="conversation-row-sidebar"], .agy-sidebar-row, [data-testid="sidebar-navigation-items"] > a, [data-testid="sidebar-navigation-items"] > button, [data-testid="sidebar-navigation-items"] > div > a, [data-testid="sidebar-navigation-items"] > div > button';

    const targets = [];
    for (const inst of this.sidebarInstances.values()) {
      const rows = safeQueryAll(inst.panelEl, rowSel);
      for (const r of rows) {
        if (!targets.includes(r)) targets.push(r);
      }
    }

    // Detach any item no longer in targets (e.g. conversation rows handed over to NativeLiquidLensTrack)
    for (const [el, ctrl] of Array.from(this.dragControllers.entries())) {
      if (!targets.includes(el)) {
        ctrl.destroy();
        el.removeAttribute('data-agy-lgc-drag-item');
        this.dragControllers.delete(el);
      }
    }

    for (const itemEl of targets) {
      let ctrl = this.dragControllers.get(itemEl);
      if (!ctrl) {
        this._internalMutation = true;
        itemEl.setAttribute('data-agy-lgc-drag-item', '1');
        this._internalMutation = false;
        ctrl = new LiquidDragStretchController({
          hitTarget: itemEl,
          visualTargets: [itemEl],
          win: this.win,
          maxTravel: 20,
          maxStretch: 0.18,
          stretchGain: 0.00024,
          stiffness: 340,
          damping: 22,
          onMotion: (level) => this._handleDragRefraction(itemEl, level),
        });
        this.dragControllers.set(itemEl, ctrl);
      }
      ctrl.setOptions({ enabled: true, intensityScale, baseLightAngle: baseAngle });
    }
  }

  _detachAllDragItems() {
    for (const [el, ctrl] of this.dragControllers) {
      ctrl.destroy();
      el.removeAttribute('data-agy-lgc-drag-item');
    }
    this.dragControllers.clear();
  }

  _detachSidebar(panelEl) {
    const inst = this.sidebarInstances.get(panelEl);
    if (!inst) return;
    inst.lightCtrl.destroy();
    inst.sidebarLens?.destroy();
    inst.rowAttrObs?.disconnect();
    this._internalMutation = true;
    panelEl.style.removeProperty('backdrop-filter');
    panelEl.style.removeProperty('-webkit-backdrop-filter');
    panelEl.style.removeProperty('background-color');
    panelEl.style.removeProperty('background-image');
    panelEl.style.removeProperty('border-radius');
    panelEl.removeAttribute(DOM_IDS.attrSidebarPanel);
    if (inst.navEl) inst.navEl.removeAttribute(DOM_IDS.attrSidebarNav);
    if (inst.listEl) inst.listEl.removeAttribute(DOM_IDS.attrSidebarList);
    for (const w of inst.shellWraps) w.removeAttribute(DOM_IDS.attrSidebarShell);
    for (const layer of inst.layers) {
      if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    }
    this._internalMutation = false;
    this.sidebarInstances.delete(panelEl);
  }

  _detachAllSidebars() {
    for (const [el] of Array.from(this.sidebarInstances.entries())) {
      this._detachSidebar(el);
    }
  }

  _ensureMenubarPill() {
    const tmb = this.doc?.querySelector?.('[data-testid="title-menu-bar"]');
    if (!tmb) return;
    const items = safeQueryAll(tmb, '[data-testid="title-menu-bar-item"]').filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (items.length === 0) return;

    this._internalMutation = true;
    // Tag enclosing top titlebar row (direct child of .agy-shell) so its z-index elevates above the glass sidebar
    let rowHost = tmb.parentElement;
    for (let i = 0; i < 4 && rowHost && rowHost !== this.doc.body; i++) {
      if (rowHost.parentElement?.classList?.contains('agy-shell') || rowHost.classList?.contains('shrink-0')) {
        if (rowHost.getAttribute('data-agy-lgc-titlebar-row') !== '1') {
          rowHost.setAttribute('data-agy-lgc-titlebar-row', '1');
        }
        this._titlebarRowEl = rowHost;
        break;
      }
      rowHost = rowHost.parentElement;
    }

    // Tag each menu item's direct slot wrapper inside title-menu-bar so CSS docks them vertically at right-center
    const slots = [];
    for (const item of items) {
      const slot = item.parentElement;
      if (slot && slot.parentElement === tmb) {
        if (slot.getAttribute('data-agy-lgc-menubar-slot') !== '1') {
          slot.setAttribute('data-agy-lgc-menubar-slot', '1');
        }
        slots.push(slot);
      }
    }
    this._menubarSlots = slots;

    let pill = tmb.querySelector(':scope > .agy-lgc-menubar-pill');
    if (!pill) {
      pill = this.doc.createElement('div');
      pill.className = 'agy-lgc-menubar-pill';
      pill.setAttribute('aria-hidden', 'true');
      const light = this.doc.createElement('div');
      light.className = 'agy-lgc-light-layer';
      const rim = this.doc.createElement('div');
      rim.className = 'agy-lgc-rim-layer';
      pill.append(light, rim);
      tmb.insertBefore(pill, tmb.firstChild);
    }
    this._internalMutation = false;
    this._menubarPill = pill;
    this._positionMenubarPill(tmb, items, pill);

    const sw = this.config?.sessionSwitcher || {};
    const menubarLensOn = this.config?.sidebar?.enabled !== false && sw.menubarLensEnabled !== false;

    if (!this._menubarLens) {
      this._internalMutation = true;
      this._menubarLens = new NativeLiquidLensTrack({
        doc: this.doc,
        win: this.win,
        containerEl: pill,
        hitContainerEl: tmb,
        outerSwayEl: pill,
        axis: 'vertical',
        hideWhenIdle: true,
        useShadowDom: true,
        getItems: () =>
          safeQueryAll(tmb, '[data-testid="title-menu-bar-item"]').map((el, i) => ({
            id: `menubar-item-${i}`,
            el,
            isActive: el.hasAttribute('data-popup-open'),
          })),
        shouldIgnoreStart: (e) => !e.target?.closest?.('[data-testid="title-menu-bar-item"], .agy-lgc-menubar-pill'),
        onActivateItem: (winner) => {
          try {
            winner?.el?.click?.();
          } catch {
            /* ignore */
          }
        },
        onMotion: (level, isDragging) => this._handleDragRefraction('menubar-lens', level, isDragging),
      });
      this._internalMutation = false;

      if (typeof this.win.MutationObserver === 'function') {
        this._menubarPopupObs = new this.win.MutationObserver(() => {
          if (this._internalMutation) return;
          this._internalMutation = true;
          for (const slot of this._menubarSlots || []) {
            const open = Boolean(slot.querySelector('[data-popup-open]'));
            if (open) slot.setAttribute('data-agy-lgc-slot-open', '1');
            else slot.removeAttribute('data-agy-lgc-slot-open');
          }
          this._internalMutation = false;
          this._menubarLens?.syncSlots(false);
        });
        this._menubarPopupObs.observe(tmb, {
          attributes: true,
          attributeFilter: ['data-popup-open'],
          subtree: true,
        });
      }
    }

    this._menubarLens.setOptions({
      enabled: menubarLensOn,
      physics: {
        stretchIntensity: sw.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
        inertiaIntensity: sw.inertiaIntensity ?? 105,
        magneticStrength: sw.magneticStrength ?? 115,
        reboundSpeed: sw.reboundSpeed ?? 115,
        refractionStrength: sw.refractionStrength ?? 58,
      },
    });
    this._menubarLens.syncSlots(false);

    if (!this._menubarObserver && typeof this.win.ResizeObserver === 'function') {
      this._menubarObserver = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._menubarObserver.observe(tmb);
    }

    if (!this._menubarResizeHandler) {
      this._menubarResizeHandler = () => this._scheduleLayoutSync();
      this.win.addEventListener('resize', this._menubarResizeHandler, { passive: true });
    }

    this._ensureTopNavigationBar();
  }

  _scheduleLayoutSync() {
    if (this._layoutSyncRaf) return;
    this._layoutSyncRaf = this.win.requestAnimationFrame(() => {
      this._layoutSyncRaf = 0;
      if (!this.config?.enabled) return;
      const curTmb = this.doc?.querySelector?.('[data-testid="title-menu-bar"]');
      if (curTmb && this._menubarPill?.isConnected) {
        const curItems = safeQueryAll(curTmb, '[data-testid="title-menu-bar-item"]');
        this._positionMenubarPill(curTmb, curItems, this._menubarPill);
        this._menubarLens?.syncSlots(false);
      }
      this._ensureSidebarTopbarAlignment();
      this._ensureOutlineTriggerPosition();
      if (typeof this.onLayoutChange === 'function') this.onLayoutChange();
    });
  }

  _ensureTopNavigationBar() {
    const toolbar = this.doc?.querySelector?.('[data-testid="pane-titlebar-toolbar"]');
    if (!toolbar) return;
    const header = toolbar.parentElement;
    const auxBtn = this.doc?.querySelector?.('[data-testid="toggle-aux-sidebar"]');
    const auxWrap = auxBtn?.parentElement;
    this._internalMutation = true;
    if (toolbar.getAttribute('data-agy-lgc-nav-toolbar') !== '1') {
      toolbar.setAttribute('data-agy-lgc-nav-toolbar', '1');
    }
    this._navToolbarEl = toolbar;
    if (header) {
      if (header.getAttribute('data-agy-lgc-nav-header') !== '1') {
        header.setAttribute('data-agy-lgc-nav-header', '1');
      }
      this._navHeaderEl = header;
      const centerNav = Array.from(header.children).find((c) => c !== toolbar);
      if (centerNav && centerNav.getAttribute('data-agy-lgc-nav-center') !== '1') {
        centerNav.setAttribute('data-agy-lgc-nav-center', '1');
        this._navCenterEl = centerNav;
      }
    }
    if (auxWrap && auxWrap.getAttribute('data-agy-lgc-aux-wrap') !== '1') {
      auxWrap.setAttribute('data-agy-lgc-aux-wrap', '1');
      this._auxWrapEl = auxWrap;
    }
    this._internalMutation = false;
  }

  _detachTopNavigationBar() {
    this._internalMutation = true;
    if (this._navToolbarEl) {
      this._navToolbarEl.removeAttribute('data-agy-lgc-nav-toolbar');
      this._navToolbarEl = null;
    }
    if (this._navHeaderEl) {
      this._navHeaderEl.removeAttribute('data-agy-lgc-nav-header');
      this._navHeaderEl = null;
    }
    if (this._navCenterEl) {
      this._navCenterEl.removeAttribute('data-agy-lgc-nav-center');
      this._navCenterEl = null;
    }
    this._internalMutation = false;
  }

  _positionMenubarPill(tmb, items, pill) {
    if (!items || items.length === 0 || !pill) return;

    const pillRight = 10;
    const pillWidth = 36;
    const slotRight = pillRight + Math.round((pillWidth - 28) / 2); // 14px -> dead-centered inside 36px pill
    const padY = 8;
    const gapY = 4;

    const heights = items.map((it) => {
      const r = it.getBoundingClientRect();
      return Math.max(36, Math.round(r.height || 40));
    });
    const contentH = heights.reduce((a, b) => a + b, 0) + gapY * Math.max(0, items.length - 1);
    const pillH = contentH + padY * 2;
    const winH = this.win?.innerHeight || 900;
    const pillTop = Math.max(82, Math.round((winH - pillH) / 2));

    const geomKey = `${pillRight}:${pillTop}:${pillWidth}:${pillH}:${heights.join(',')}`;
    if (this._menubarPillGeomKey === geomKey && this._menubarPillGeomEl === pill) return;
    this._menubarPillGeomKey = geomKey;
    this._menubarPillGeomEl = pill;

    this._internalMutation = true;
    pill.style.left = 'auto';
    pill.style.right = `${pillRight}px`;
    pill.style.top = `${pillTop}px`;
    pill.style.width = `${pillWidth}px`;
    pill.style.height = `${pillH}px`;

    let curY = pillTop + padY;
    for (let i = 0; i < items.length; i++) {
      const slot = items[i].parentElement;
      if (slot && slot.parentElement === tmb) {
        slot.style.left = 'auto';
        slot.style.right = `${slotRight}px`;
        slot.style.top = `${curY}px`;
        slot.style.height = `${heights[i]}px`;
      }
      curY += heights[i] + gapY;
    }
    this._internalMutation = false;
  }

  _ensureSidebarTopbarAlignment() {
    const appBtn = this.doc?.querySelector?.('[data-testid="app-icon-new-conversation-button"]');
    const cluster = appBtn?.closest?.('.absolute');
    if (!cluster) return;

    const sb = this.doc?.querySelector?.(`[${DOM_IDS.attrSidebarPanel}="1"]`);
    const sbRect = sb?.getBoundingClientRect?.();
    const isSidebarOpen = Boolean(
      this.config?.enabled &&
      this.config?.sidebar?.enabled !== false &&
      sb &&
      sbRect &&
      sbRect.width > 120 &&
      sbRect.height > 120,
    );

    if (!isSidebarOpen) {
      this._detachSidebarTopbarAlignment();
      return;
    }

    const navEl = sb.querySelector(`[${DOM_IDS.attrSidebarNav}="1"]`);
    const navRect = navEl?.getBoundingClientRect?.();
    const firstNavIcon = navEl?.querySelector?.('button svg, a svg');
    const firstNavIconRect = firstNavIcon?.getBoundingClientRect?.();
    const containingEl = cluster.offsetParent || cluster.parentElement;
    const parentRect = containingEl?.getBoundingClientRect?.() || { left: 0, top: 30 };

    // Align ✦ icon center with `新建会话` icon center on the left, and 🔍 right edge with `Ctrl+N` on the right!
    const desiredLeftAbs =
      firstNavIconRect && firstNavIconRect.width > 0
        ? Math.round(firstNavIconRect.left + firstNavIconRect.width / 2 - 16)
        : navRect && navRect.width > 100
          ? Math.round(navRect.left + 4)
          : Math.round(sbRect.left + 13);
    const desiredRightAbs =
      navRect && navRect.width > 100
        ? Math.round(navRect.right - 2)
        : Math.round(sbRect.right - 11);
    const targetWidth = Math.max(140, desiredRightAbs - desiredLeftAbs);

    // Vertically center the 28px icon strip neatly inside the gap between sidebar top border and first nav row
    const headerZoneTop = sbRect.top;
    const headerZoneBottom = navRect && navRect.top > sbRect.top + 32 ? navRect.top : sbRect.top + 41;
    const centerY = (headerZoneTop + headerZoneBottom) / 2;
    const targetTopRel = Math.max(8, Math.round(centerY - 14 - parentRect.top));
    const targetLeftRel = Math.max(12, Math.round(desiredLeftAbs - parentRect.left));

    const topbarKey = `${targetLeftRel}:${targetTopRel}:${Math.round(targetWidth)}`;
    if (topbarKey !== this._appliedTopbarKey || this._sbTopbarEl !== cluster) {
      this._appliedTopbarKey = topbarKey;
      this._internalMutation = true;
      cluster.setAttribute('data-agy-lgc-sb-topbar', '1');
      cluster.style.setProperty('--lgc-sb-topbar-left', `${targetLeftRel}px`);
      cluster.style.setProperty('--lgc-sb-topbar-top', `${targetTopRel}px`);
      cluster.style.setProperty('--lgc-sb-topbar-width', `${Math.round(targetWidth)}px`);
      this._sbTopbarEl = cluster;
      this._internalMutation = false;
    }

    if (!this._sbTopbarResizeObs && typeof this.win.ResizeObserver === 'function') {
      this._sbTopbarResizeObs = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._sbTopbarResizeObs.observe(sb);
    }
  }

  _ensureOutlineTriggerPosition() {
    const html = this.doc?.documentElement;
    if (!html || !this.config?.enabled) return;

    const btn = this.doc?.querySelector?.('button.ag-cs-nav-outline-trigger');
    const convNav = this.doc?.querySelector?.('[data-testid="conversation-navigator"]');
    const convView = this.doc?.querySelector?.('[data-testid="conversation-view"]');
    const sb = this.doc?.querySelector?.(`[${DOM_IDS.attrSidebarPanel}="1"]`);
    const tabsEl = this.doc?.getElementById?.('ag-om-session-tabs');

    const sbRect = sb?.getBoundingClientRect?.();
    const convRect = convView?.getBoundingClientRect?.();
    const tabsRect = tabsEl?.getBoundingClientRect?.();

    const sbOpen = Boolean(sb && sbRect && sbRect.width > 120 && sbRect.height > 120);
    const hasTabs = Boolean(tabsEl && tabsRect && tabsRect.height > 12 && tabsRect.bottom > 70 && tabsRect.bottom < 160);

    // Anchor cleanly 12px inside the conversation viewport left edge & strictly right of open sidebar
    let leftPx = sbOpen ? Math.round(sbRect.right + 14) : 14;
    if (convRect && convRect.width > 100) {
      leftPx = Math.max(leftPx, Math.round(convRect.left + 12));
    }

    // Sit cleanly below optional conversation tabs (`对话 / 文件`), or 12px below header if no tabs
    let topPx = hasTabs
      ? Math.round(tabsRect.bottom + 10)
      : convRect && convRect.top >= 60
        ? Math.round(convRect.top + 12)
        : 84;
    topPx = Math.max(80, topPx);

    const outlineKey = `${leftPx}:${topPx}`;
    const convNavWrap = convNav?.parentElement;
    const needsNavWrapTag = Boolean(convNavWrap && convNavWrap.getAttribute('data-agy-lgc-conv-nav-wrap') !== '1');
    if (outlineKey !== this._appliedOutlineKey || this._outlineBtnEl !== btn || needsNavWrapTag) {
      this._appliedOutlineKey = outlineKey;
      this._internalMutation = true;
      if (needsNavWrapTag) {
        convNavWrap.setAttribute('data-agy-lgc-conv-nav-wrap', '1');
        this._convNavWrapEl = convNavWrap;
      }
      if (btn) {
        // Inline !important beats third-party ID-selector `top: 44px !important` overrides deterministically (ZERO <html> writes!)
        btn.style.setProperty('position', 'fixed', 'important');
        btn.style.setProperty('left', `${leftPx}px`, 'important');
        btn.style.setProperty('top', `${topPx}px`, 'important');
        btn.style.setProperty('right', 'auto', 'important');
        btn.style.setProperty('bottom', 'auto', 'important');
        btn.style.setProperty('z-index', '62', 'important');
        btn.style.setProperty('visibility', 'visible', 'important');
        this._outlineBtnEl = btn;
      }
      this._internalMutation = false;
    }

    if (convView && this._outlineConvObserved !== convView && typeof this.win.ResizeObserver === 'function') {
      if (this._outlineResizeObs) this._outlineResizeObs.disconnect();
      this._outlineResizeObs = new this.win.ResizeObserver(() => this._scheduleLayoutSync());
      this._outlineResizeObs.observe(convView);
      this._outlineConvObserved = convView;
    }
  }

  _detachOutlineTriggerPosition() {
    if (this._outlineResizeObs) {
      this._outlineResizeObs.disconnect();
      this._outlineResizeObs = null;
      this._outlineConvObserved = null;
    }
    const html = this.doc?.documentElement;
    const btn = this._outlineBtnEl || this.doc?.querySelector?.('button.ag-cs-nav-outline-trigger');
    this._internalMutation = true;
    html?.style?.removeProperty('--lgc-outline-left');
    html?.style?.removeProperty('--lgc-outline-top');
    if (btn) {
      btn.style.removeProperty('position');
      btn.style.removeProperty('left');
      btn.style.removeProperty('top');
      btn.style.removeProperty('right');
      btn.style.removeProperty('bottom');
      btn.style.removeProperty('z-index');
      btn.style.removeProperty('visibility');
    }
    this._outlineBtnEl = null;
    this._internalMutation = false;
  }

  _detachSidebarTopbarAlignment() {
    this._detachOutlineTriggerPosition();
    if (this._sbTopbarResizeObs) {
      this._sbTopbarResizeObs.disconnect();
      this._sbTopbarResizeObs = null;
    }
    const cluster = this._sbTopbarEl || this.doc?.querySelector?.('[data-agy-lgc-sb-topbar="1"]');
    if (!cluster) return;
    this._internalMutation = true;
    cluster.removeAttribute('data-agy-lgc-sb-topbar');
    cluster.style.removeProperty('--lgc-sb-topbar-left');
    cluster.style.removeProperty('--lgc-sb-topbar-top');
    cluster.style.removeProperty('--lgc-sb-topbar-width');
    this._sbTopbarEl = null;
    this._internalMutation = false;
  }

  _detachMenubarPill() {
    this._menubarLens?.destroy();
    this._menubarLens = null;
    if (this._menubarPopupObs) {
      this._menubarPopupObs.disconnect();
      this._menubarPopupObs = null;
    }
    if (this._menubarObserver) {
      this._menubarObserver.disconnect();
      this._menubarObserver = null;
    }
    if (this._menubarResizeHandler) {
      this.win.removeEventListener('resize', this._menubarResizeHandler);
      this._menubarResizeHandler = null;
    }
    const pill = this._menubarPill || this.doc?.querySelector?.('[data-testid="title-menu-bar"] > .agy-lgc-menubar-pill');
    if (pill && pill.parentNode) {
      this._internalMutation = true;
      pill.parentNode.removeChild(pill);
      this._internalMutation = false;
    }
    if (Array.isArray(this._menubarSlots)) {
      this._internalMutation = true;
      for (const slot of this._menubarSlots) {
        slot.removeAttribute('data-agy-lgc-menubar-slot');
        slot.style.removeProperty('left');
        slot.style.removeProperty('right');
        slot.style.removeProperty('top');
        slot.style.removeProperty('height');
      }
      this._menubarSlots = [];
      this._internalMutation = false;
    }
    if (this._titlebarRowEl) {
      this._titlebarRowEl.removeAttribute('data-agy-lgc-titlebar-row');
      this._titlebarRowEl = null;
    }
    this._detachSidebarTopbarAlignment();
    this._detachTopNavigationBar();
    this._menubarPill = null;
  }

  _syncTriSwitchStyle(theme = 'dark') {
    const tri = this.doc?.getElementById?.('ag-theme-tri-switch-host');
    const sr = tri?.shadowRoot;
    if (!sr) return;
    const isLight = theme === 'light';
    let st = sr.getElementById('agy-lgc-tri-style');
    if (!st) {
      st = this.doc.createElement('style');
      st.id = 'agy-lgc-tri-style';
      sr.appendChild(st);
    }
    // Scale proportionally to fill the vacated top-left slot directly above the 244px glass sidebar
    // while keeping .track's native 372px internal width so JS 0/125/250 thumb stops remain pixel-exact!
    const nextCss = `
      :host {
        width: 238px !important;
        height: 27px !important;
        margin-left: 0 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .wrap {
        zoom: 0.64 !important;
      }
      .bloom, .halo, .reflect { display: none !important; }
      .track {
        width: 372px !important;
        height: 42px !important;
        border-radius: 999px !important;
        background: ${isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)'} !important;
        border: 1.6px solid ${isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.18)'} !important;
        box-shadow: inset 0 2px 6px rgba(0, 0, 0, ${isLight ? '0.08' : '0.32'}), inset 0 -1px 1px rgba(255, 255, 255, 0.14) !important;
      }
      .stop-hints {
        padding: 0 10px !important;
      }
      .stop-hint svg {
        width: 22px !important;
        height: 22px !important;
        stroke-width: 2.2 !important;
      }
      .anchor {
        top: 4px !important;
        left: 10px !important;
        width: 102px !important;
        height: 34px !important;
      }
      .body {
        border-radius: 999px !important;
        background: ${
          isLight
            ? 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(238, 240, 245, 0.88) 100%)'
            : 'linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(255, 255, 255, 0.08) 100%)'
        } !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, ${isLight ? '0.14' : '0.42'}), inset 0 1.4px 1px rgba(255, 255, 255, ${isLight ? '0.96' : '0.52'}) !important;
      }
      .crisp {
        inset: -1px !important;
        border-radius: 999px !important;
        padding: 1.6px !important;
      }
      .crisp::before {
        background: conic-gradient(from 132deg, rgba(255,255,255,0.10) 0deg, rgba(255,255,255,0.10) 200deg, rgba(255,255,255,0.78) 315deg, rgba(255,255,255,0.22) 360deg) !important;
      }
      canvas {
        width: 25px !important;
        height: 25px !important;
      }
    `;
    if (st.textContent !== nextCss) st.textContent = nextCss;
  }

  _detachTriSwitchStyle() {
    const tri = this.doc?.getElementById?.('ag-theme-tri-switch-host');
    const st = tri?.shadowRoot?.getElementById?.('agy-lgc-tri-style');
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  _detachAllComposers() {
    for (const [el] of Array.from(this.instances.entries())) {
      this._detachComposer(el);
    }
    for (const [scrollEl, fn] of Array.from(this._scrollBindings.entries())) {
      scrollEl.removeEventListener('scroll', fn);
      this._scrollBindings.delete(scrollEl);
    }
  }

  applyConfig(config) {
    this.config = config;
    const html = this.doc?.documentElement;

    if (!config.enabled) {
      this._appliedRootVars.clear();
      this._appliedRootAttrs.clear();
      this._appliedTopbarKey = '';
      this._appliedOutlineKey = '';
      if (html) {
        html.removeAttribute(DOM_IDS.attrActive);
        html.removeAttribute('data-agy-lgc-svg-refract');
        html.removeAttribute('data-agy-lgc-flow');
        html.removeAttribute(DOM_IDS.attrTheme);
        html.removeAttribute(DOM_IDS.attrPerf);
        html.removeAttribute(DOM_IDS.attrSidebarFloating);
        html.removeAttribute(DOM_IDS.attrSidebarRows);
        html.removeAttribute(DOM_IDS.attrSidebarLens);
        html.removeAttribute(DOM_IDS.attrMenubarLens);
        html.removeAttribute(DOM_IDS.attrGlobalAmbient);
        html.removeAttribute(DOM_IDS.attrGlobalConv);
        html.removeAttribute(DOM_IDS.attrGlobalModals);
        html.removeAttribute(DOM_IDS.attrGlobalPanes);
        html.removeAttribute(DOM_IDS.attrGlobalPages);
      }
      this._detachAllComposers();
      this._detachAllSidebars();
      this._detachAllDragItems();
      this._detachMenubarPill();
      this._detachTriSwitchStyle();
      this._syncReducedMotionStyle(false);
      this.settingsCtrl?.detach();
      this.svgHost.destroy();
      this._emitTelemetry({ composerCount: 0, sidebarCount: 0 });
      return;
    }

    if (html) {
      const gs = config.globalSurfaces || {};
      const gOn = config.glassEnabled !== false;
      this._setRootAttr(html, DOM_IDS.attrSidebarFloating, config.sidebar?.floatingInset !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrSidebarRows, config.sidebar?.rowGlassHighlight !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalAmbient, gOn && gs.ambientBackdrop !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalConv, gOn && gs.conversationStream !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalModals, gOn && gs.modalsAndPopovers !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalPanes, gOn && gs.workbenchPanes !== false ? '1' : '0');
      this._setRootAttr(html, DOM_IDS.attrGlobalPages, gOn && gs.secondaryPages !== false ? '1' : '0');
    }

    this._ensureStyleSheet();
    if (html) this._setRootAttr(html, DOM_IDS.attrActive, '1');
    this.scanAndAttach();

    for (const inst of this.instances.values()) {
      inst.sizingCtrl.updateConfig(config);
    }
    this.refreshEnvironmentAndTokens();
  }

  _setRootAttr(html, key, val) {
    if (this._appliedRootAttrs.get(key) === val) return;
    this._appliedRootAttrs.set(key, val);
    html.setAttribute(key, val);
  }

  _setRootVar(html, key, val) {
    if (this._appliedRootVars.get(key) === val) return;
    this._appliedRootVars.set(key, val);
    html.style.setProperty(key, val);
  }

  _collectLiveGlassRoots() {
    const roots = [];
    const seen = new Set();
    const push = (el) => {
      if (el && el.isConnected && !seen.has(el)) {
        seen.add(el);
        roots.push(el);
      }
    };
    for (const inst of this.instances.values()) push(inst.composerEl);
    for (const inst of this.sidebarInstances.values()) push(inst.panelEl);
    push(this._menubarPill);
    push(this.doc?.querySelector?.('[data-agy-lgc-titlebar-row="1"]'));
    push(this.settingsCtrl?.modalEl);
    push(this.settingsCtrl?.backdropEl);
    push(this.doc?.getElementById?.(DOM_IDS.controlCenterHost));
    push(this.doc?.getElementById?.(DOM_IDS.sessionBottomHost));
    push(this.doc?.getElementById?.(DOM_IDS.sessionLeftHost));
    push(this.doc?.querySelector?.('[data-agy-lgc-outline-trigger="1"]'));
    push(this.doc?.querySelector?.('[data-agy-lgc-outline-panel="1"]'));
    for (const pop of safeQueryAll(this.doc, '[role="menu"], [role="listbox"], .om-st-more-menu')) {
      push(pop);
    }
    return roots;
  }

  _flushLiveScrubToRoot() {
    if (this._rootVarFlushTimer) {
      this.win.clearTimeout(this._rootVarFlushTimer);
      this._rootVarFlushTimer = 0;
    }
    const html = this.doc?.documentElement;
    if (html && this._liveScrubPendingVars.size > 0) {
      for (const [k, v] of this._liveScrubPendingVars.entries()) {
        this._setRootVar(html, k, v);
      }
      this._liveScrubPendingVars.clear();
    }
    if (this._liveScrubScopedMap.size > 0) {
      for (const [el, keys] of this._liveScrubScopedMap.entries()) {
        if (!el || !el.isConnected) continue;
        for (const k of keys) el.style.removeProperty(k);
      }
      this._liveScrubScopedMap.clear();
    }
  }

  /**
   * Fast optical-only config path (for live sliders, presets, refraction & animation tweaks):
   * - Skips full DOM rescan (`scanAndAttach`), GPU environment readback, and session scraping
   * - During active slider drag (`liveScrub: true`), scopes changed CSS vars directly to active glass roots
   *   (3x faster than full-document `<html>` recalc!) and commits once to `<html>` on release/settle
   */
  applyOpticalConfigFast(config, { liveScrub = false } = {}) {
    this.config = config;
    if (!config?.enabled) {
      this._flushLiveScrubToRoot();
      this.applyConfig(config);
      return;
    }
    this.refreshEnvironmentAndTokens({
      skipEnvSample: true,
      skipSessionScan: true,
      skipTextUnder: true,
      liveScrub,
    });
  }

  refreshEnvironmentAndTokens({ skipEnvSample = false, skipSessionScan = false, skipTextUnder = false, skipSidebarSync = false, liveScrub = false } = {}) {
    if (!this.config?.enabled) return;
    this._lastSampleTs = Date.now();
    const html = this.doc?.documentElement;
    if (!html) return;

    const firstInst = this.instances.values().next().value || null;
    const settingsCovering = Boolean(this.settingsCtrl?.modalEl?.isConnected);
    let primaryEnv;
    if ((skipEnvSample || settingsCovering) && this._lastComputed?.env) {
      primaryEnv = {
        ...this._lastComputed.env,
        detectedTheme: this.envSampler.detectHostTheme(firstInst?.composerEl),
      };
    } else {
      primaryEnv =
        this.config.refraction?.environmentAware && firstInst
          ? this.envSampler.sampleBehind(firstInst.composerEl)
          : {
              detectedTheme: this.envSampler.detectHostTheme(firstInst?.composerEl),
              source: 'theme',
            };
    }

    const computed = computeGlassTokens(this.config, primaryEnv, this.capabilities);

    this._lastComputed = computed;
    this._setRootAttr(html, DOM_IDS.attrTheme, computed.theme);
    this._setRootAttr(html, DOM_IDS.attrPerf, computed.perf.tier);
    this._setRootAttr(html, 'data-agy-lgc-flow', computed.perf.enableEdgeFlow ? '1' : '0');
    this._setRootAttr(html, 'data-agy-lgc-reduced-motion', computed.perf.reduceMotion ? '1' : '0');
    this._syncReducedMotionStyle(Boolean(computed.perf.reduceMotion));

    this._baseRefractScale = computed.perf.enableSvgRefraction ? computed.refractScale : 0;
    this._lastBevelRatio = computed.bevelRatio;
    if (computed.perf.enableSvgRefraction && computed.refractScale > 0) {
      const mounted = this.svgHost.ensureMounted(computed.refractScale, computed.bevelRatio);
      this._setRootAttr(html, 'data-agy-lgc-svg-refract', mounted ? '1' : '0');
    } else {
      this._setRootAttr(html, 'data-agy-lgc-svg-refract', '0');
      this.svgHost.setScale(0);
    }

    // Diffed CSS variable updates:
    // - During active slider scrub (`liveScrub: true`), write changed vars ONLY to active visible glass roots (~3x faster than <html> full-tree recalc)
    //   and flush once to `<html>` when drag ends (`liveScrub: false` or 220ms idle).
    if (liveScrub) {
      const changedEntries = [];
      for (const [k, v] of Object.entries(computed.vars)) {
        const cur = this._liveScrubPendingVars.has(k)
          ? this._liveScrubPendingVars.get(k)
          : this._appliedRootVars.get(k);
        if (cur !== v) {
          this._liveScrubPendingVars.set(k, v);
          changedEntries.push([k, v]);
        }
      }
      if (changedEntries.length > 0) {
        const targets = this._collectLiveGlassRoots();
        for (const el of targets) {
          let keySet = this._liveScrubScopedMap.get(el);
          if (!keySet) {
            keySet = new Set();
            this._liveScrubScopedMap.set(el, keySet);
          }
          for (let i = 0; i < changedEntries.length; i++) {
            const [k, v] = changedEntries[i];
            el.style.setProperty(k, v);
            keySet.add(k);
          }
        }
      }
      if (this._rootVarFlushTimer) this.win.clearTimeout(this._rootVarFlushTimer);
      this._rootVarFlushTimer = this.win.setTimeout(() => this._flushLiveScrubToRoot(), 220);
    } else {
      if (this._liveScrubScopedMap.size > 0 || this._liveScrubPendingVars.size > 0) {
        this._flushLiveScrubToRoot();
      }
      for (const [k, v] of Object.entries(computed.vars)) {
        this._setRootVar(html, k, v);
      }
    }

    for (const inst of this.instances.values()) {
      inst.lightCtrl.setEnabled(computed.perf.enableMouseLight);
      const normalBackdrop = computed.vars['--lgc-g1-backdrop'];
      const normalBg = `${computed.vars['--lgc-g1-bg']}, linear-gradient(90deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
      inst._normalBackdrop = normalBackdrop;
      inst._normalBg = normalBg;
      if (inst.composerEl.style.backgroundColor !== 'transparent') {
        inst.composerEl.style.setProperty('background-color', 'transparent', 'important');
      }

      if (!skipTextUnder && !settingsCovering) {
        const nextScrollEl =
          this._findConversationScroller(inst.columnEl, inst.composerEl, inst.hierarchy?.dockEl) ||
          this._findConversationScroller(this.doc, inst.composerEl, inst.hierarchy?.dockEl);
        inst.textAwareCtrl?.setScrollEl(nextScrollEl);
        inst.textAwareCtrl?.setEnabled(this.config.material?.smartTextTransparency !== false);
        const isTextUnder = Boolean(inst.textAwareCtrl?.evaluate(true));
        this._applyComposerClearState(inst, isTextUnder);
      } else {
        this._applyComposerClearState(inst, Boolean(inst.textAwareCtrl?.active));
      }

      const isMulti = inst.composerEl.getAttribute(DOM_IDS.attrMultiline) === '1';
      const nextRadius = isMulti ? computed.vars['--lgc-radius-expanded'] : computed.vars['--lgc-radius'];
      if (inst._appliedRadius !== nextRadius) {
        inst._appliedRadius = nextRadius;
        inst.composerEl.style.setProperty('border-radius', nextRadius, 'important');
      }
    }

    const sbDragEnabled =
      this.config.sidebar?.enabled !== false &&
      this.config.sidebar?.dragStretchEnabled !== false &&
      !computed.perf.reduceMotion;
    const sbDragScale = (this.config.sidebar?.dragStretchIntensity ?? 115) / 100;

    const swCfg = this.config.sessionSwitcher || {};
    const sbLensOn = this.config.sidebar?.enabled !== false && swCfg.sidebarLensEnabled !== false && !computed.perf.reduceMotion;
    const mbLensOn = this.config.sidebar?.enabled !== false && swCfg.menubarLensEnabled !== false && !computed.perf.reduceMotion;
    this._setRootAttr(html, DOM_IDS.attrSidebarLens, sbLensOn ? '1' : '0');
    this._setRootAttr(html, DOM_IDS.attrMenubarLens, mbLensOn ? '1' : '0');

    const lensPhysics = {
      stretchIntensity: swCfg.stretchIntensity ?? this.config.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };

    const g2Bd = computed.vars['--lgc-g2-backdrop'];
    const g2Img = `${computed.vars['--lgc-g2-bg']}, linear-gradient(180deg, ${computed.vars['--lgc-env-left']} 0%, ${computed.vars['--lgc-env-center']} 50%, ${computed.vars['--lgc-env-right']} 100%)`;
    for (const inst of this.sidebarInstances.values()) {
      inst.lightCtrl.setOptions({
        enabled: sbDragEnabled,
        intensityScale: sbDragScale,
        baseLightAngle: this.config.refraction?.highlightAngle ?? 135,
      });
      inst.sidebarLens?.setOptions({ enabled: sbLensOn, physics: lensPhysics });
      if (!skipEnvSample && !skipSidebarSync) inst.sidebarLens?.syncSlots(false);
      if (inst._appliedBd !== g2Bd) {
        inst._appliedBd = g2Bd;
        inst.panelEl.style.setProperty('backdrop-filter', g2Bd, 'important');
        inst.panelEl.style.setProperty('-webkit-backdrop-filter', g2Bd, 'important');
      }
      if (inst.panelEl.style.backgroundColor !== 'transparent') {
        inst.panelEl.style.setProperty('background-color', 'transparent', 'important');
      }
      if (inst._appliedBg !== g2Img) {
        inst._appliedBg = g2Img;
        inst.panelEl.style.setProperty('background-image', g2Img, 'important');
      }
    }

    if (this.config.sidebar?.enabled !== false) {
      if (!skipEnvSample && !skipSidebarSync) {
        this._syncTriSwitchStyle(computed.theme);
        this._syncSidebarDragControllers();
        this._ensureTopNavigationBar();
      }
      this._menubarLens?.setOptions({ enabled: mbLensOn, physics: lensPhysics });
      if (!skipEnvSample && !skipSidebarSync) this._menubarLens?.syncSlots(false);
      if (this._menubarPill) {
        const g1Bd = computed.vars['--lgc-g1-backdrop'];
        if (this._menubarPillAppliedBd !== g1Bd) {
          this._menubarPillAppliedBd = g1Bd;
          this._menubarPill.style.setProperty('backdrop-filter', g1Bd, 'important');
          this._menubarPill.style.setProperty('-webkit-backdrop-filter', g1Bd, 'important');
        }
      }
    } else {
      this._detachMenubarPill();
      this._detachAllDragItems();
      this._detachTriSwitchStyle();
    }

    if (!skipEnvSample || settingsCovering) {
      this._syncSettingsModal(computed, lensPhysics);
    }

    if (skipSessionScan) {
      this._lastTelemetry = {
        ...this._lastTelemetry,
        theme: computed.theme,
        perfTier: computed.perf.tier,
        svgRefraction: computed.perf.enableSvgRefraction && computed.refractScale > 0,
        refractScale: computed.refractScale,
        updatedAt: Date.now(),
      };
      return;
    }

    const sessions = this.sessionBridge.scanSessions();
    this._emitTelemetry({
      composerCount: this.instances.size,
      sidebarCount: this.sidebarInstances.size,
      sessionCount: sessions.length,
      sessions,
      theme: computed.theme,
      perfTier: computed.perf.tier,
      svgRefraction: computed.perf.enableSvgRefraction && computed.refractScale > 0,
      refractScale: computed.refractScale,
      envAvgRgb: computed.env.avgRgb,
      envLeftRgb: computed.env.leftRgb,
      envCenterRgb: computed.env.centerRgb,
      envRightRgb: computed.env.rightRgb,
      envLuma: Number(computed.env.luma.toFixed(3)),
      envSource: computed.env.source,
      capabilities: this.capabilities,
    });
  }

  _emitTelemetry(patch) {
    this._lastTelemetry = { ...this._lastTelemetry, ...patch, updatedAt: Date.now() };
    if (typeof this.onTelemetry === 'function') {
      try {
        this.onTelemetry(this._lastTelemetry);
      } catch {
        /* ignore */
      }
    }
  }

  _syncSettingsModal(computed = this._lastComputed, physics = null) {
    if (!this.settingsCtrl) return;
    const swCfg = this.config?.sessionSwitcher || {};
    const effectivePhysics = physics || {
      stretchIntensity: swCfg.stretchIntensity ?? this.config?.sidebar?.dragStretchIntensity ?? 115,
      inertiaIntensity: swCfg.inertiaIntensity ?? 105,
      magneticStrength: swCfg.magneticStrength ?? 115,
      reboundSpeed: swCfg.reboundSpeed ?? 115,
      refractionStrength: swCfg.refractionStrength ?? 58,
    };
    this.settingsCtrl.sync(this.config, {
      mouseLight: computed?.perf?.enableMouseLight !== false,
      physics: effectivePhysics,
    });
  }

  getSettingsState() {
    return this.settingsCtrl
      ? this.settingsCtrl.getState()
      : { open: false, activeTab: null, hasLens: false, segmentedCount: 0, reducedMotion: false };
  }

  isReducedMotion() {
    if (this._lastComputed?.perf) {
      return Boolean(this._lastComputed.perf.reduceMotion);
    }
    if (this.config?.reducedMotion === 'on') return true;
    if (this.config?.reducedMotion === 'off') return false;
    return Boolean(this.capabilities?.prefersReducedMotion);
  }

  getTelemetry() {
    return { ...this._lastTelemetry };
  }

  getSessionsSnapshot() {
    return this.sessionBridge.scanSessions();
  }

  _syncReducedMotionStyle(reduced) {
    if (!this.doc) return;
    const id = 'agy-lgc-reduced-motion-style';
    const existing = this.doc.getElementById(id);
    if (!reduced) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    const st = this.doc.createElement('style');
    st.id = id;
    st.setAttribute('data-agy-lgc-own', '1');
    st.textContent =
      'html[data-agy-lgc-reduced-motion="1"] *,html[data-agy-lgc-reduced-motion="1"] *::before,html[data-agy-lgc-reduced-motion="1"] *::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;animation-delay:0ms!important;transition-duration:0.01ms!important;}';
    (this.doc.head || this.doc.documentElement)?.appendChild(st);
  }

  switchToSession(id) {
    const res = this.sessionBridge.switchToSession(id);
    if (res.ok) {
      this._scheduleDeferredSwitchSync(220);
    }
    return res;
  }

  destroy() {
    if (this._bodyObserver) {
      this._bodyObserver.disconnect();
      this._bodyObserver = null;
    }
    if (this._themeObserver) {
      this._themeObserver.disconnect();
      this._themeObserver = null;
    }
    if (this._rescanTimer) {
      this.win.clearTimeout(this._rescanTimer);
      this._rescanTimer = 0;
    }
    if (this._sampleTimer) {
      this.win.clearTimeout(this._sampleTimer);
      this._sampleTimer = 0;
    }
    if (this._scrollSampleTimer) {
      this.win.clearTimeout(this._scrollSampleTimer);
      this._scrollSampleTimer = 0;
    }
    if (this._switchSyncTimer) {
      this.win.clearTimeout(this._switchSyncTimer);
      this._switchSyncTimer = 0;
    }
    if (this._layoutSyncRaf) {
      this.win.cancelAnimationFrame(this._layoutSyncRaf);
      this._layoutSyncRaf = 0;
    }
    this._flushLiveScrubToRoot();
    this._appliedRootVars.clear();
    this._appliedRootAttrs.clear();
    this._appliedTopbarKey = '';
    this._appliedOutlineKey = '';
    if (this._auxWrapEl) {
      this._auxWrapEl.removeAttribute('data-agy-lgc-aux-wrap');
      this._auxWrapEl = null;
    }
    if (this._convNavWrapEl) {
      this._convNavWrapEl.removeAttribute('data-agy-lgc-conv-nav-wrap');
      this._convNavWrapEl = null;
    }

    this._detachAllComposers();
    this._detachAllSidebars();
    this._detachAllDragItems();
    this._detachMenubarPill();
    this._detachTriSwitchStyle();
    this._syncReducedMotionStyle(false);
    this.settingsCtrl?.destroy();
    this.svgHost.destroy();

    const style = this.doc?.getElementById(DOM_IDS.styleTag);
    if (style && style.parentNode) style.parentNode.removeChild(style);

    const html = this.doc?.documentElement;
    if (html) {
      html.removeAttribute(DOM_IDS.attrActive);
      html.removeAttribute(DOM_IDS.attrTheme);
      html.removeAttribute(DOM_IDS.attrPerf);
      html.removeAttribute('data-agy-lgc-svg-refract');
      html.removeAttribute('data-agy-lgc-flow');
      html.removeAttribute(DOM_IDS.attrSidebarLens);
      html.removeAttribute(DOM_IDS.attrMenubarLens);
      html.removeAttribute(DOM_IDS.attrSidebarFloating);
      html.removeAttribute(DOM_IDS.attrSidebarRows);
      html.removeAttribute(DOM_IDS.attrGlobalAmbient);
      html.removeAttribute(DOM_IDS.attrGlobalConv);
      html.removeAttribute(DOM_IDS.attrGlobalModals);
      html.removeAttribute(DOM_IDS.attrGlobalPanes);
      html.removeAttribute(DOM_IDS.attrGlobalPages);
    }
  }
}
