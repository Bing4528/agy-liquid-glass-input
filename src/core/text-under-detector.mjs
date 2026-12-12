// Smart Composer Text-Underneath Detector & Input-Priority Guard.
// Detects whether chat text is visibly positioned underneath the floating Liquid Glass composer:
//   1. If the composer input contains ANY character or symbol (or active IME composition) -> ALWAYS stays normal (false).
//   2. If the composer input is empty AND visible chat text intersects the composer box -> enters ultra-transparent mode (true).
//   3. If the composer input is empty AND NO text sits underneath the composer -> stays normal (false).

const IGNORED_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'CANVAS', 'IMG', 'VIDEO', 'IFRAME', 'HR', 'BR']);

const IGNORED_ANCESTOR_SELECTOR = [
  '[data-agy-lgc-composer="1"]',
  '[data-agy-lgc-switcher-root="1"]',
  '[data-agy-lgc-cc="1"]',
  '#agy-lgc-fcc-host',
  '#agy-lgc-session-top-host',
  '#agy-lgc-session-bottom-host',
  '#agy-we-backdrop-root',
  '[aria-hidden="true"]',
].join(',');

/**
 * Returns true if the composer input has ANY user-entered character or symbol
 * (including spaces, punctuation, emoji, or active IME composition).
 * Strictly avoids `.innerText` so empty-editor checks NEVER trigger forced synchronous layout!
 */
export function hasComposerInputContent(editorEl, isComposing = false) {
  if (isComposing) return true;
  if (!editorEl) return false;
  if (typeof editorEl.value === 'string') {
    return editorEl.value.length > 0;
  }
  const rawText = editorEl.textContent;
  if (rawText !== null && rawText !== undefined) {
    const cleaned = String(rawText).replace(/[\u200B-\u200D\uFEFF\r\n]/g, '');
    if (cleaned.length > 0) return true;
    // Check non-text inline chips/mentions/images without touching layout
    if (typeof editorEl.querySelector === 'function') {
      return Boolean(editorEl.querySelector('img, [data-mention], [data-chip], [contenteditable="false"]'));
    }
    return false;
  }
  return false;
}

/**
 * Pure bounding-box intersection check with inner margin so 1px edge graze doesn't flicker.
 */
export function rectsOverlap(a, b) {
  return a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
}

/**
 * Fast bounding-box-pruned DOM scan to check if ANY visible non-whitespace text glyph
 * inside `contentRoot` intersects `composerEl`'s screen bounding box.
 */
export function detectTextUnderComposer(composerEl, doc = document, contentRoot = null, cachedComposerRect = null) {
  if (!composerEl || !composerEl.isConnected || !doc) return false;
  const cr = cachedComposerRect && cachedComposerRect.width > 0 ? cachedComposerRect : composerEl.getBoundingClientRect();
  if (cr.width < 40 || cr.height < 16) return false;

  const box = {
    left: cr.left + 6,
    right: cr.right - 6,
    top: cr.top + 4,
    bottom: cr.bottom - 4,
  };
  if (box.right <= box.left || box.bottom <= box.top) return false;

  const liveContentRoot = contentRoot && contentRoot.isConnected ? contentRoot : null;
  const convView = composerEl.closest?.('[data-testid="conversation-view"]') || null;
  const root =
    liveContentRoot ||
    convView?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
    convView ||
    doc.querySelector?.('[data-testid="autoscroll-viewport"]') ||
    doc.body;
  if (!root || !root.isConnected) return false;

  const win = doc.defaultView || (typeof window !== 'undefined' ? window : null);
  const range = typeof doc.createRange === 'function' ? doc.createRange() : null;
  if (!range) return false;

  // Stack entries: { node, parentTracker } where parentTracker prunes monotonic upper off-screen siblings in O(1)
  const stack = [{ node: root, tracker: null }];
  let visited = 0;
  const MAX_NODES = 1600;

  while (stack.length > 0 && visited < MAX_NODES) {
    const entry = stack.pop();
    const node = entry.node;
    const tracker = entry.tracker;
    if (tracker && tracker.pruned) continue;
    visited += 1;
    if (!node) continue;

    if (node.nodeType === 3) {
      const val = node.nodeValue;
      if (!val || val.trim().length === 0) continue;
      const parent = node.parentElement;
      if (!parent || composerEl.contains(parent)) continue;
      try {
        range.selectNodeContents(node);
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const r = rects[i];
          if (r.width < 2 || r.height < 2) continue;
          if (rectsOverlap(r, box)) {
            if (win) {
              const cs = win.getComputedStyle(parent);
              if (cs.visibility === 'hidden' || Number(cs.opacity) <= 0.02) continue;
            }
            return true;
          }
        }
      } catch {
        /* ignore detached range */
      }
      continue;
    }

    if (node.nodeType !== 1) continue;
    if (node === composerEl || composerEl.contains(node)) continue;
    if (IGNORED_TAGS.has(node.tagName)) continue;
    if (node.matches?.(IGNORED_ANCESTOR_SELECTOR)) continue;

    // Bounding-box prune non-root containers completely outside the composer rect
    // Also detect monotonic vertical message lists so once 6 consecutive siblings are above `box.top`,
    // upper off-screen chat history is pruned in O(1) instead of calling getBoundingClientRect thousands of times!
    if (node !== root && !node.contains(composerEl)) {
      const nr = node.getBoundingClientRect();
      if (nr.width > 0 && nr.height > 0) {
        if (nr.bottom <= box.top) {
          if (tracker) {
            if (nr.bottom <= tracker.lastBottom + 4) {
              tracker.aboveStreak += 1;
              tracker.lastBottom = nr.bottom;
              if (tracker.aboveStreak >= 6 && tracker.totalKids >= 10) {
                tracker.pruned = true;
              }
            } else {
              tracker.aboveStreak = 1;
              tracker.lastBottom = nr.bottom;
            }
          }
          continue;
        }
        if (tracker) {
          tracker.aboveStreak = 0;
        }
        if (!rectsOverlap(nr, box)) continue;
      }
    }

    // Push children forward so LIFO stack.pop() walks BOTTOM-TO-TOP (newest messages behind composer first!)
    const kids = node.childNodes;
    const childTracker = kids.length >= 10 ? { totalKids: kids.length, aboveStreak: 0, lastBottom: Infinity, pruned: false } : null;
    for (let i = 0; i < kids.length; i++) {
      stack.push({ node: kids[i], tracker: childTracker });
    }
  }

  return false;
}

/**
 * Pure decision function combining input content priority and underlying text presence.
 */
export function computeComposerClearState({ enabled = true, hasInput = false, hasTextUnder = false } = {}) {
  if (!enabled) return false;
  if (hasInput) return false;
  return Boolean(hasTextUnder);
}

/**
 * Lifecycle-managed controller bound to a single composer instance.
 * Watches scroll, resize, streaming DOM updates, and user typing/IME with 0ms typing restore.
 */
export class ComposerTextAwareController {
  constructor({ composerEl, editorEl, scrollEl, win = window, doc = document, onChange = null, isQuietWindow = null } = {}) {
    this.composerEl = composerEl;
    this.editorEl = editorEl || null;
    this.scrollEl = scrollEl || null;
    this.captureScrollRoot = null;
    this.win = win;
    this.doc = doc;
    this.onChange = typeof onChange === 'function' ? onChange : () => {};
    this.isQuietWindow = typeof isQuietWindow === 'function' ? isQuietWindow : null;

    this.enabled = true;
    this.paused = false;
    this.isComposing = false;
    this.active = false;
    this._raf = 0;
    this._mutTimer = 0;
    this._scrollThrottleTimer = 0;
    this._lastEvalTs = 0;
    this._cachedComposerRect = null;
    this._clearTimer = 0;
    this._pendingTarget = null;
    this._destroyed = false;
    this._editorObs = null;
    this._scrollObs = null;
    this._resizeObs = null;

    this._onInputImmediate = this._onInputImmediate.bind(this);
    this._onCompositionStart = this._onCompositionStart.bind(this);
    this._onCompositionEnd = this._onCompositionEnd.bind(this);
    this._onScrollOrLayout = this._onScrollOrLayout.bind(this);
    this._onScrollMutation = this._onScrollMutation.bind(this);

    this._bind();
  }

  _bindEditor(editorEl) {
    if (!editorEl) return;
    const evts = ['input', 'keyup', 'paste', 'cut', 'change'];
    for (const e of evts) {
      editorEl.addEventListener(e, this._onInputImmediate, { passive: true });
    }
    editorEl.addEventListener('compositionstart', this._onCompositionStart, { passive: true });
    editorEl.addEventListener('compositionupdate', this._onCompositionStart, { passive: true });
    editorEl.addEventListener('compositionend', this._onCompositionEnd, { passive: true });

    if (typeof this.win.MutationObserver === 'function') {
      this._editorObs = new this.win.MutationObserver(this._onInputImmediate);
      this._editorObs.observe(editorEl, { characterData: true, childList: true, subtree: true });
    }
  }

  _unbindEditor(editorEl) {
    if (editorEl) {
      const evts = ['input', 'keyup', 'paste', 'cut', 'change'];
      for (const e of evts) {
        editorEl.removeEventListener(e, this._onInputImmediate);
      }
      editorEl.removeEventListener('compositionstart', this._onCompositionStart);
      editorEl.removeEventListener('compositionupdate', this._onCompositionStart);
      editorEl.removeEventListener('compositionend', this._onCompositionEnd);
    }
    if (this._editorObs) {
      this._editorObs.disconnect();
      this._editorObs = null;
    }
  }

  _bindScrollRoot() {
    if (this.captureScrollRoot) {
      this.captureScrollRoot.removeEventListener('scroll', this._onScrollOrLayout, true);
      this.captureScrollRoot = null;
    }
    if (this._scrollObs) {
      this._scrollObs.disconnect();
      this._scrollObs = null;
    }
    if (this._destroyed) return;
    const convView = this.composerEl?.closest?.('[data-testid="conversation-view"]') || null;
    const capRoot = convView || this.scrollEl || null;
    if (capRoot) {
      // Capture-phase scroll listener catches ALL nested scrollers (scroll events do not bubble!)
      capRoot.addEventListener('scroll', this._onScrollOrLayout, { passive: true, capture: true });
      this.captureScrollRoot = capRoot;
    }
    const obsRoot = this.scrollEl || convView;
    if (obsRoot && typeof this.win.MutationObserver === 'function') {
      this._scrollObs = new this.win.MutationObserver(this._onScrollMutation);
      this._scrollObs.observe(obsRoot, { childList: true, subtree: true, characterData: true });
    }
  }

  _bind() {
    this._bindEditor(this.editorEl);
    this._bindScrollRoot();
    this._onResizeInvalidate = () => {
      this._cachedComposerRect = null;
      this._onScrollOrLayout();
    };
    this.win.addEventListener('resize', this._onResizeInvalidate, { passive: true });

    if (typeof this.win.ResizeObserver === 'function' && this.composerEl) {
      this._resizeObs = new this.win.ResizeObserver(this._onResizeInvalidate);
      this._resizeObs.observe(this.composerEl);
    }
  }

  setEditorEl(nextEditorEl) {
    if (nextEditorEl === this.editorEl) return;
    this._unbindEditor(this.editorEl);
    this.editorEl = nextEditorEl || null;
    if (!this._destroyed) {
      this._bindEditor(this.editorEl);
      this.evaluate(true);
    }
  }

  setEnabled(flag) {
    const next = Boolean(flag);
    if (this.enabled === next) return;
    this.enabled = next;
    if (!this.paused) this.evaluate(true);
  }

  setPaused(flag) {
    const next = Boolean(flag);
    if (this.paused === next) return;
    this.paused = next;
    if (!next && !this._destroyed) {
      this._onScrollOrLayout();
    }
  }

  setScrollEl(nextScrollEl) {
    if (nextScrollEl === this.scrollEl && this.captureScrollRoot?.isConnected) return;
    this.scrollEl = nextScrollEl || null;
    this._bindScrollRoot();
    this._onScrollOrLayout();
  }

  _ensureLiveTargets() {
    if (this._destroyed || !this.composerEl?.isConnected) return;
    if (!this.editorEl || !this.editorEl.isConnected) {
      const liveEd = this.composerEl.querySelector?.('[contenteditable="true"], textarea') || null;
      if (liveEd && liveEd !== this.editorEl) {
        this._unbindEditor(this.editorEl);
        this.editorEl = liveEd;
        this._bindEditor(liveEd);
      }
    }
    if (!this.scrollEl || !this.scrollEl.isConnected || !this.captureScrollRoot?.isConnected) {
      const convView = this.composerEl.closest?.('[data-testid="conversation-view"]') || null;
      const liveScroll =
        convView?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
        this.doc?.querySelector?.('[data-testid="autoscroll-viewport"]') ||
        convView ||
        null;
      if (liveScroll && (liveScroll !== this.scrollEl || !this.captureScrollRoot?.isConnected)) {
        this.scrollEl = liveScroll;
        this._bindScrollRoot();
      }
    }
  }

  _onCompositionStart() {
    this.isComposing = true;
    this.evaluate(true);
  }

  _onCompositionEnd() {
    this.isComposing = false;
    this.evaluate(true);
  }

  _onInputImmediate() {
    // Immediate 0ms evaluation when user types or deletes text
    this.evaluate(true);
  }

  _onScrollMutation() {
    if (this._destroyed || this.paused || this._mutTimer) return;
    this._mutTimer = this.win.setTimeout(() => {
      this._mutTimer = 0;
      this._onScrollOrLayout();
    }, 80);
  }

  _onScrollOrLayout() {
    if (this._destroyed || this.paused || this._raf || this._scrollThrottleTimer) return;
    if (this.isQuietWindow && this.isQuietWindow()) {
      this._scrollThrottleTimer = this.win.setTimeout(() => {
        this._scrollThrottleTimer = 0;
        if (!this._destroyed && !this.paused) this._onScrollOrLayout();
      }, 240);
      return;
    }
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = now - (this._lastEvalTs || 0);
    if (elapsed < 90) {
      this._scrollThrottleTimer = this.win.setTimeout(() => {
        this._scrollThrottleTimer = 0;
        if (!this._destroyed && !this.paused && !this._raf) {
          this._raf = this.win.requestAnimationFrame(() => {
            this._raf = 0;
            this._lastEvalTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
            this.evaluate(false);
          });
        }
      }, 90 - Math.max(0, Math.floor(elapsed)));
      return;
    }
    this._raf = this.win.requestAnimationFrame(() => {
      this._raf = 0;
      this._lastEvalTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.evaluate(false);
    });
  }

  evaluate(immediate = false) {
    if (this._destroyed || this.paused) return this.active;
    this._ensureLiveTargets();
    const hasInput = hasComposerInputContent(this.editorEl, this.isComposing);
    if (!this.enabled || hasInput) {
      this._commit(false);
      return false;
    }

    if (!this._cachedComposerRect || immediate) {
      this._cachedComposerRect = this.composerEl?.getBoundingClientRect?.() || null;
    }
    const hasTextUnder = detectTextUnderComposer(this.composerEl, this.doc, this.scrollEl, this._cachedComposerRect);
    const next = computeComposerClearState({ enabled: this.enabled, hasInput, hasTextUnder });

    if (immediate || next === this.active) {
      this._commit(next);
      return this.active;
    }

    // Non-starving 32ms hysteresis on scroll-boundary transitions:
    // - Prevents 1px edge flicker when bouncing true<->false
    // - NEVER cancels an already-pending timer for the SAME target state, so continuous wheel/inertia scrolling
    //   or rapid streaming output ALWAYS transitions cleanly within 32ms instead of starving!
    if (this._clearTimer && this._pendingTarget === next) {
      return this.active;
    }
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._pendingTarget = next;
    this._clearTimer = this.win.setTimeout(() => {
      this._clearTimer = 0;
      this._pendingTarget = null;
      if (this._destroyed || this.paused) return;
      const reInput = hasComposerInputContent(this.editorEl, this.isComposing);
      const reText = reInput ? false : detectTextUnderComposer(this.composerEl, this.doc, this.scrollEl, this._cachedComposerRect);
      this._commit(computeComposerClearState({ enabled: this.enabled, hasInput: reInput, hasTextUnder: reText }));
    }, 32);

    return this.active;
  }

  _commit(nextActive) {
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._pendingTarget = null;
    if (nextActive === this.active) return;
    this.active = nextActive;
    this.onChange(this.active);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    if (this._raf) {
      this.win.cancelAnimationFrame?.(this._raf);
      this._raf = 0;
    }
    if (this._mutTimer) {
      this.win.clearTimeout(this._mutTimer);
      this._mutTimer = 0;
    }
    if (this._scrollThrottleTimer) {
      this.win.clearTimeout(this._scrollThrottleTimer);
      this._scrollThrottleTimer = 0;
    }
    if (this._clearTimer) {
      this.win.clearTimeout(this._clearTimer);
      this._clearTimer = 0;
    }
    this._unbindEditor(this.editorEl);
    if (this.captureScrollRoot) {
      this.captureScrollRoot.removeEventListener('scroll', this._onScrollOrLayout, true);
      this.captureScrollRoot = null;
    }
    this.win.removeEventListener('resize', this._onResizeInvalidate || this._onScrollOrLayout);
    if (this._scrollObs) this._scrollObs.disconnect();
    if (this._resizeObs) this._resizeObs.disconnect();
    if (this.active) {
      this.active = false;
      this.onChange(false);
    }
  }
}
