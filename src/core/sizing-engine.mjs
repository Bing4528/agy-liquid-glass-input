// Smart Adaptive Sizing Engine for Liquid Glass Chat Input (PART 04).
// Supports both <textarea> and Antigravity [role="combobox"][contenteditable="true"].
// Every sizing slider (minHeight, maxHeight, minWidth, maxWidth, padding, fontSize, sendButtonSize, bottomOffset)
// produces smooth, immediate geometric updates.

import { DOM_IDS } from '../shared/schema.mjs';
import { clamp } from './glass-tokens.mjs';

export function computeAdaptiveDimensions({
  contentHeight = 24,
  isEmpty = true,
  chromeHeight = 30,
  containerWidth = 960,
  viewportWidth = 1280,
  sizing = {},
} = {}) {
  const autoExpand = sizing.autoExpand !== false;
  const minH = Number(sizing.minHeight) || 56;
  const maxH = Math.max(minH + 24, Number(sizing.maxHeight) || 220);
  const minW = Number(sizing.minWidth) || 320;
  const maxW = Math.max(minW + 40, Number(sizing.maxWidth) || 900);
  const padY = Number(sizing.paddingY) || 12;
  const fontSize = Number(sizing.fontSize) || 15;

  const singleLineEditorH = Math.max(22, Math.round(fontSize * 1.52));
  const gapAllowance = chromeHeight > 0 ? 6 : 0;
  const editorMinH = Math.max(singleLineEditorH, minH - padY * 2 - chromeHeight - gapAllowance);
  const editorMaxH = Math.max(editorMinH + 16, maxH - padY * 2 - chromeHeight - gapAllowance);

  let targetEditorH;
  if (!autoExpand || isEmpty) {
    targetEditorH = editorMinH;
  } else {
    targetEditorH = clamp(Math.ceil(contentHeight), editorMinH, editorMaxH);
  }

  const isScrollable = autoExpand && !isEmpty && Math.ceil(contentHeight) > editorMaxH + 1;
  const isMultiline = !isEmpty && targetEditorH > singleLineEditorH + 10;
  const totalComposerH = clamp(targetEditorH + padY * 2 + chromeHeight + gapAllowance, minH, maxH);

  const gutter = viewportWidth <= 640 ? 16 : viewportWidth <= 900 ? 24 : 32;
  const available = Math.max(220, Math.min(containerWidth || viewportWidth, viewportWidth) - gutter);
  const effectiveMaxWidth = clamp(Math.min(maxW, available), Math.min(minW, available), maxW);

  return {
    editorHeight: targetEditorH,
    editorMinHeight: editorMinH,
    editorMaxHeight: editorMaxH,
    composerHeight: totalComposerH,
    effectiveMaxWidth: Math.round(effectiveMaxWidth),
    isScrollable,
    isMultiline,
  };
}

function readEditorText(editorEl) {
  if (!editorEl) return '';
  if (editorEl.tagName === 'TEXTAREA' || editorEl.tagName === 'INPUT') {
    return String(editorEl.value || '');
  }
  // Strictly avoid `.innerText` so composer mount & sizing never trigger forced synchronous layout!
  return String(editorEl.textContent || '').replace(/[\u200B\r\n]+$/g, '');
}

export class AdaptiveSizingController {
  constructor({ composerEl, editorEl, footerEl = null, columnEl = null, win = window, doc = document }) {
    this.composerEl = composerEl;
    this.editorEl = editorEl;
    this.footerEl = footerEl;
    this.columnEl = columnEl || composerEl?.parentElement || null;
    this.win = win;
    this.doc = doc;
    this.config = null;

    this._abort = new AbortController();
    this._resizeObserver = null;
    this._editorObserver = null;
    this._measureRaf = 0;
    this._sendTimer = 0;
    this._prevHadText = false;
    this._savedStyles = {
      editorHeight: editorEl ? editorEl.style.height : '',
      editorMinHeight: editorEl ? editorEl.style.minHeight : '',
      editorOverflowY: editorEl ? editorEl.style.overflowY : '',
    };

    this._scheduleMeasure = this._scheduleMeasure.bind(this);
    this._onFocusIn = this._onFocusIn.bind(this);
    this._onFocusOut = this._onFocusOut.bind(this);
    this._onKeyDown = this._onKeyDown.bind(this);

    this._bindEvents();
  }

  _bindEvents() {
    const sig = this._abort.signal;
    if (this.editorEl) {
      this.editorEl.addEventListener('input', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('paste', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('cut', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('compositionend', this._scheduleMeasure, { passive: true, signal: sig });
      this.editorEl.addEventListener('keydown', this._onKeyDown, { passive: true, signal: sig });

      if (this.editorEl.tagName !== 'TEXTAREA' && typeof this.win.MutationObserver === 'function') {
        this._editorObserver = new this.win.MutationObserver(() => this._scheduleMeasure());
        this._editorObserver.observe(this.editorEl, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      }
    }

    if (this.composerEl) {
      this.composerEl.addEventListener('focusin', this._onFocusIn, { passive: true, signal: sig });
      this.composerEl.addEventListener('focusout', this._onFocusOut, { passive: true, signal: sig });
    }

    this.win.addEventListener('resize', this._scheduleMeasure, { passive: true, signal: sig });

    if (typeof this.win.ResizeObserver === 'function' && this.columnEl) {
      this._resizeObserver = new this.win.ResizeObserver(() => this._scheduleMeasure());
      this._resizeObserver.observe(this.columnEl);
    }
  }

  _onFocusIn() {
    this.composerEl?.setAttribute(DOM_IDS.attrFocused, '1');
  }

  _onFocusOut(e) {
    if (!this.composerEl) return;
    if (e.relatedTarget && this.composerEl.contains(e.relatedTarget)) return;
    this.composerEl.removeAttribute(DOM_IDS.attrFocused);
  }

  _onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      const hadText = readEditorText(this.editorEl).trim().length > 0;
      if (hadText) {
        this.triggerSendPulse();
        this.win.setTimeout(() => this._scheduleMeasure(), 45);
        this.win.setTimeout(() => this._scheduleMeasure(), 160);
      }
    } else if (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete') {
      this._scheduleMeasure();
    }
  }

  triggerSendPulse() {
    if (!this.composerEl || !this.config?.animation?.sendAnimation) return;
    this.composerEl.removeAttribute(DOM_IDS.attrSending);
    void this.composerEl.offsetWidth;
    this.composerEl.setAttribute(DOM_IDS.attrSending, '1');
    if (this._sendTimer) this.win.clearTimeout(this._sendTimer);
    this._sendTimer = this.win.setTimeout(() => {
      this.composerEl?.removeAttribute(DOM_IDS.attrSending);
      this._sendTimer = 0;
    }, 380);
  }

  updateConfig(config) {
    this.config = config;
    return this.measureNow();
  }

  _scheduleMeasure() {
    if (this._measureRaf) return;
    this._measureRaf = this.win.requestAnimationFrame(() => {
      this._measureRaf = 0;
      this.measureNow();
    });
  }

  _measureNaturalEditorHeight() {
    if (!this.editorEl) return 24;
    const isTextarea = this.editorEl.tagName === 'TEXTAREA';
    const prevTransition = this.editorEl.style.transition;
    const prevHeight = this.editorEl.style.height;
    const prevMinH = this.editorEl.style.minHeight;
    const prevOverflow = this.editorEl.style.overflowY;

    this.editorEl.style.transition = 'none';
    this.editorEl.style.overflowY = 'hidden';
    this.editorEl.style.minHeight = '0px';
    this.editorEl.style.height = isTextarea ? '0px' : 'auto';
    const natural = this.editorEl.scrollHeight || 24;

    this.editorEl.style.height = prevHeight;
    this.editorEl.style.minHeight = prevMinH;
    this.editorEl.style.overflowY = prevOverflow;
    if (prevHeight) void this.editorEl.offsetHeight;
    this.editorEl.style.transition = prevTransition;
    return natural;
  }

  measureNow() {
    if (!this.composerEl || !this.composerEl.isConnected || !this.config) return null;
    const sizing = this.config.sizing || {};
    const text = readEditorText(this.editorEl);
    const isEmpty = text.trim().length === 0;

    if (this._prevHadText && isEmpty) {
      this.triggerSendPulse();
    }
    this._prevHadText = !isEmpty;

    const colRect = this.columnEl?.getBoundingClientRect?.();
    // Skip transient 0px layout-stutter frames (e.g. during tab transition) so composer never jumps wildly
    if (colRect && colRect.width > 0 && colRect.width < 120) return null;
    const containerWidth = colRect && colRect.width >= 120 ? colRect.width : this.win.innerWidth || 1280;
    const viewportWidth = this.win.innerWidth || 1280;
    const footerRect = this.footerEl?.getBoundingClientRect?.();
    const chromeHeight = footerRect && footerRect.height > 0 && footerRect.height < 96 ? Math.round(footerRect.height) : 0;

    const contentHeight = isEmpty ? 0 : this._measureNaturalEditorHeight();
    const dims = computeAdaptiveDimensions({
      contentHeight,
      isEmpty,
      chromeHeight,
      containerWidth,
      viewportWidth,
      sizing,
    });

    const effMaxW = `${dims.effectiveMaxWidth}px`;
    const edMaxH = `${dims.editorMaxHeight}px`;
    const liveH = `${dims.composerHeight}px`;
    if (this.composerEl.style.getPropertyValue('--lgc-effective-max-width') !== effMaxW) {
      this.composerEl.style.setProperty('--lgc-effective-max-width', effMaxW);
    }
    if (this.composerEl.style.getPropertyValue('--lgc-editor-max-height') !== edMaxH) {
      this.composerEl.style.setProperty('--lgc-editor-max-height', edMaxH);
    }
    const rootStyle = this.doc?.documentElement?.style;
    if (rootStyle) {
      if (rootStyle.getPropertyValue('--lgc-effective-max-width') !== effMaxW) {
        rootStyle.setProperty('--lgc-effective-max-width', effMaxW);
      }
      if (rootStyle.getPropertyValue('--lgc-composer-live-h') !== liveH) {
        rootStyle.setProperty('--lgc-composer-live-h', liveH);
      }
    }

    if (this.editorEl) {
      const minH = `${dims.editorMinHeight}px`;
      const nextH = sizing.autoExpand ? `${dims.editorHeight}px` : minH;
      const nextOv = sizing.autoExpand ? (dims.isScrollable ? 'auto' : 'hidden') : 'auto';
      if (this.editorEl.style.minHeight !== minH) this.editorEl.style.minHeight = minH;
      if (this.editorEl.style.height !== nextH) this.editorEl.style.height = nextH;
      if (this.editorEl.style.overflowY !== nextOv) this.editorEl.style.overflowY = nextOv;
    }

    if (dims.isMultiline) {
      if (this.composerEl.getAttribute(DOM_IDS.attrMultiline) !== '1') {
        this.composerEl.setAttribute(DOM_IDS.attrMultiline, '1');
      }
    } else if (this.composerEl.hasAttribute(DOM_IDS.attrMultiline)) {
      this.composerEl.removeAttribute(DOM_IDS.attrMultiline);
    }

    if (dims.isScrollable) {
      if (this.composerEl.getAttribute(DOM_IDS.attrScrollable) !== '1') {
        this.composerEl.setAttribute(DOM_IDS.attrScrollable, '1');
      }
    } else if (this.composerEl.hasAttribute(DOM_IDS.attrScrollable)) {
      this.composerEl.removeAttribute(DOM_IDS.attrScrollable);
    }

    return dims;
  }

  destroy({ keepRootVars = false } = {}) {
    this._abort.abort();
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._editorObserver) {
      this._editorObserver.disconnect();
      this._editorObserver = null;
    }
    if (this._measureRaf) {
      this.win.cancelAnimationFrame(this._measureRaf);
      this._measureRaf = 0;
    }
    if (this._sendTimer) {
      this.win.clearTimeout(this._sendTimer);
      this._sendTimer = 0;
    }
    if (this.editorEl) {
      this.editorEl.style.height = this._savedStyles.editorHeight;
      this.editorEl.style.minHeight = this._savedStyles.editorMinHeight;
      this.editorEl.style.overflowY = this._savedStyles.editorOverflowY;
    }
    if (this.composerEl) {
      this.composerEl.style.removeProperty('--lgc-effective-max-width');
      this.composerEl.style.removeProperty('--lgc-editor-max-height');
      this.composerEl.removeAttribute(DOM_IDS.attrMultiline);
      this.composerEl.removeAttribute(DOM_IDS.attrFocused);
      this.composerEl.removeAttribute(DOM_IDS.attrSending);
      this.composerEl.removeAttribute(DOM_IDS.attrScrollable);
    }
    if (!keepRootVars) {
      this.doc?.documentElement?.style.removeProperty('--lgc-composer-live-h');
    }
  }
}
