// Independent Shadow-DOM Liquid Glass Floating Control Center (PART 06).
// Restrained Apple macOS / visionOS Control Center aesthetic — zero neon, zero emojis,
// quiet monochrome glass, 100% style-isolated from Antigravity host CSS.

import { DOM_IDS } from '../shared/schema.mjs';
import { getAllPresets } from '../shared/presets.mjs';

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

function makeGlassGlyph(doc) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '13');
  svg.setAttribute('fill', 'none');
  const r1 = doc.createElementNS(ns, 'rect');
  r1.setAttribute('x', '2');
  r1.setAttribute('y', '4');
  r1.setAttribute('width', '12');
  r1.setAttribute('height', '8');
  r1.setAttribute('rx', '4');
  r1.setAttribute('stroke', 'currentColor');
  r1.setAttribute('stroke-width', '1.4');
  const c1 = doc.createElementNS(ns, 'circle');
  c1.setAttribute('cx', '10.5');
  c1.setAttribute('cy', '8');
  c1.setAttribute('r', '1.8');
  c1.setAttribute('fill', 'currentColor');
  svg.append(r1, c1);
  return svg;
}

const FCC_CSS = `
:host {
  all: initial;
  position: fixed;
  z-index: 2147483000;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", sans-serif;
  color-scheme: dark light;
  user-select: none;
  -webkit-font-smoothing: antialiased;
}

.fcc-root {
  position: fixed;
  top: 0;
  left: 0;
  will-change: transform;
  --bg: rgba(24, 25, 30, 0.72);
  --bg-card: rgba(255, 255, 255, 0.055);
  --bg-card-hover: rgba(255, 255, 255, 0.095);
  --border: rgba(255, 255, 255, 0.12);
  --fg: #f5f5f7;
  --muted: rgba(235, 235, 245, 0.56);
  --active-bg: rgba(255, 255, 255, 0.16);
  --active-border: rgba(255, 255, 255, 0.34);
  --switch-on: #f5f5f7;
  --switch-knob-on: #111114;
  --primary-bg: #f5f5f7;
  --primary-fg: #111114;
  --shadow: 0 20px 48px -12px rgba(0, 0, 0, 0.58), 0 4px 12px rgba(0, 0, 0, 0.28), inset 0 1px 0.5px rgba(255, 255, 255, 0.24);
}

.fcc-root[data-theme="light"] {
  --bg: rgba(250, 250, 252, 0.78);
  --bg-card: rgba(15, 23, 42, 0.042);
  --bg-card-hover: rgba(15, 23, 42, 0.075);
  --border: rgba(15, 23, 42, 0.09);
  --fg: #1d1d1f;
  --muted: rgba(29, 29, 31, 0.54);
  --active-bg: rgba(15, 23, 42, 0.085);
  --active-border: rgba(15, 23, 42, 0.22);
  --switch-on: #1d1d1f;
  --switch-knob-on: #ffffff;
  --primary-bg: #1d1d1f;
  --primary-fg: #ffffff;
  --shadow: 0 18px 42px -12px rgba(15, 23, 42, 0.15), 0 4px 10px rgba(15, 23, 42, 0.06), inset 0 1px 0.5px rgba(255, 255, 255, 0.92);
}

.fcc-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 11px 0 9px;
  border-radius: 999px;
  background: var(--bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  backdrop-filter: blur(26px) saturate(160%);
  -webkit-backdrop-filter: blur(26px) saturate(160%);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 560;
  letter-spacing: -0.01em;
  opacity: 0.78;
  cursor: grab;
  transition: opacity 160ms ease, transform 160ms cubic-bezier(0.22, 1, 0.36, 1);
}

.fcc-pill:hover {
  opacity: 1;
  transform: translateY(-1px);
}

.fcc-pill:active {
  cursor: grabbing;
  transform: scale(0.97);
}

.fcc-pill.disabled-state {
  opacity: 0.48;
}

.fcc-panel {
  width: 296px;
  border-radius: 20px;
  background: var(--bg);
  border: 1px solid var(--border);
  box-shadow: var(--shadow);
  backdrop-filter: blur(34px) saturate(170%);
  -webkit-backdrop-filter: blur(34px) saturate(170%);
  color: var(--fg);
  overflow: hidden;
  animation: fcc-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes fcc-in {
  from { opacity: 0; transform: scale(0.96) translateY(-4px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.fcc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 13px 10px;
  border-bottom: 1px solid var(--border);
  cursor: grab;
}

.fcc-header:active {
  cursor: grabbing;
}

.fcc-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fcc-title {
  font-size: 12.5px;
  font-weight: 620;
  letter-spacing: -0.01em;
}

.fcc-win-actions {
  display: flex;
  gap: 4px;
}

.fcc-icon-btn {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--muted);
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 140ms ease, color 140ms ease;
}

.fcc-icon-btn:hover {
  background: var(--bg-card-hover);
  color: var(--fg);
}

.fcc-body {
  padding: 12px 13px 13px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  max-height: min(74vh, 500px);
  overflow-y: auto;
}

.fcc-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.fcc-toggle-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 540;
  cursor: pointer;
  transition: background 140ms ease, border-color 140ms ease;
}

.fcc-toggle-card:hover {
  background: var(--bg-card-hover);
}

.fcc-toggle-card.active {
  background: var(--active-bg);
  border-color: var(--active-border);
}

.fcc-switch {
  width: 26px;
  height: 15px;
  border-radius: 999px;
  background: rgba(128, 128, 136, 0.32);
  position: relative;
  transition: background 160ms ease;
  flex-shrink: 0;
}

.fcc-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 11px;
  height: 11px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0,0,0,0.22);
  transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background 160ms ease;
}

.fcc-toggle-card.active .fcc-switch {
  background: var(--switch-on);
}

.fcc-toggle-card.active .fcc-switch::after {
  transform: translateX(11px);
  background: var(--switch-knob-on);
}

.fcc-section-label {
  font-size: 10.5px;
  font-weight: 580;
  color: var(--muted);
  margin-bottom: 5px;
}

.fcc-select {
  width: 100%;
  height: 30px;
  padding: 0 9px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--fg);
  font-size: 12px;
  outline: none;
  cursor: pointer;
}

.fcc-select option {
  background: #1c1d22;
  color: #f5f5f7;
}

.fcc-slider-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.fcc-slider-head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
}

.fcc-slider-val {
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.fcc-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: rgba(140, 140, 150, 0.28);
  outline: none;
  cursor: pointer;
}

.fcc-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 13px;
  height: 13px;
  border-radius: 999px;
  background: #ffffff;
  border: 1px solid rgba(0, 0, 0, 0.18);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.28);
}

.fcc-footer-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  padding-top: 2px;
}

.fcc-btn {
  height: 30px;
  padding: 0 11px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--fg);
  font-size: 11.5px;
  font-weight: 580;
  cursor: pointer;
  transition: background 140ms ease, opacity 140ms ease;
}

.fcc-btn:hover {
  background: var(--bg-card-hover);
}

.fcc-btn.primary {
  background: var(--primary-bg);
  border-color: transparent;
  color: var(--primary-fg);
}

.fcc-btn.primary:hover {
  opacity: 0.9;
}

.fcc-hidden {
  display: none !important;
}
`;

export class FloatingControlCenter {
  constructor({ win = window, doc = document, onPatch, onPreset, onReset, onOpenStudio }) {
    this.win = win;
    this.doc = doc;
    this.onPatch = onPatch;
    this.onPreset = onPreset;
    this.onReset = onReset;
    this.onOpenStudio = onOpenStudio;

    this.config = null;
    this.theme = 'dark';
    this.hostEl = null;
    this.shadow = null;
    this.rootEl = null;
    this.pillEl = null;
    this.panelEl = null;

    this._pos = { x: null, y: null };
    this._dragging = false;
    this._dragMoved = false;
    this._dragOffset = { x: 0, y: 0 };
    this._abort = new AbortController();
    this._controls = {};
  }

  mount(config, theme = 'dark') {
    this.config = config;
    this.theme = theme;
    if (!this.doc?.body) return;

    let host = this.doc.getElementById(DOM_IDS.controlCenterHost);
    if (host) host.remove();

    host = this.doc.createElement('div');
    host.id = DOM_IDS.controlCenterHost;
    host.setAttribute('data-agy-lgc-ignore', '1');
    this.hostEl = host;
    this.shadow = host.attachShadow({ mode: 'open' });

    const style = this.doc.createElement('style');
    style.textContent = FCC_CSS;
    this.shadow.appendChild(style);

    this._buildDom();
    this.doc.body.appendChild(host);
    this.update(config, theme);

    this.win.addEventListener('resize', () => this._clampAndPosition(), {
      passive: true,
      signal: this._abort.signal,
    });
  }

  _buildDom() {
    const d = this.doc;
    this.pillEl = el(d, 'button', {
      type: 'button',
      className: 'fcc-pill',
      title: 'Liquid Glass 控制中心 (可拖动 · Ctrl+Alt+G)',
      'aria-label': 'Open Liquid Glass Control Center',
    }, [makeGlassGlyph(d), el(d, 'span', { text: 'Glass' })]);

    this._attachDrag(this.pillEl, () => this._setExpanded(true));

    const titleWrap = el(d, 'div', { className: 'fcc-title-wrap' }, [
      makeGlassGlyph(d),
      el(d, 'div', { className: 'fcc-title', text: 'Liquid Glass' }),
    ]);

    const collapseBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-icon-btn',
      text: '−',
      title: '收起',
      onClick: (e) => {
        e.stopPropagation();
        this._setExpanded(false);
      },
    });
    const closeBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-icon-btn',
      text: '×',
      title: '隐藏 (Ctrl+Alt+G 重新打开)',
      onClick: (e) => {
        e.stopPropagation();
        this.onPatch?.({ controlCenter: { visible: false, expanded: false } });
      },
    });

    const header = el(d, 'div', { className: 'fcc-header' }, [
      titleWrap,
      el(d, 'div', { className: 'fcc-win-actions' }, [collapseBtn, closeBtn]),
    ]);
    this._attachDrag(header, null);

    const mkToggle = (key, label, onClick) => {
      const sw = el(d, 'span', { className: 'fcc-switch' });
      const card = el(d, 'button', {
        type: 'button',
        className: 'fcc-toggle-card',
        'data-fcc-toggle': key,
        onClick,
      }, [el(d, 'span', { text: label }), sw]);
      this._controls[`toggle_${key}`] = card;
      return card;
    };

    const togglesGrid = el(d, 'div', { className: 'fcc-grid-2' }, [
      mkToggle('enabled', '总开关', () => this.onPatch?.({ enabled: !this.config.enabled })),
      mkToggle('glass', '玻璃材质', () => this.onPatch?.({ glassEnabled: !this.config.glassEnabled })),
      mkToggle('refract', '动态折射', () =>
        this.onPatch?.({ refraction: { dynamicRefraction: !this.config.refraction.dynamicRefraction } }),
      ),
      mkToggle('sizing', '智能尺寸', () =>
        this.onPatch?.({ sizing: { autoExpand: !this.config.sizing.autoExpand } }),
      ),
    ]);

    const sidebarToggle = mkToggle('sidebar', '左侧边栏同款液态玻璃', () =>
      this.onPatch?.({ sidebar: { enabled: !(this.config.sidebar?.enabled !== false) } }),
    );
    sidebarToggle.style.width = '100%';

    const globalToggle = mkToggle('global', '全局界面液态玻璃覆盖', () => {
      const curOn =
        this.config.globalSurfaces?.conversationStream !== false &&
        this.config.globalSurfaces?.modalsAndPopovers !== false;
      const next = !curOn;
      this.onPatch?.({
        globalSurfaces: {
          ambientBackdrop: next,
          conversationStream: next,
          modalsAndPopovers: next,
          workbenchPanes: next,
          secondaryPages: next,
          microAnimations: next,
        },
      });
    });
    globalToggle.style.width = '100%';

    const switcherGrid = el(d, 'div', { className: 'fcc-grid-2' }, [
      mkToggle('sw_sb_lens', '任务栏拖动胶囊', () =>
        this.onPatch?.({
          sessionSwitcher: { sidebarLensEnabled: !(this.config.sessionSwitcher?.sidebarLensEnabled !== false) },
        }),
      ),
      mkToggle('sw_mb_lens', '菜单栏拖动胶囊', () =>
        this.onPatch?.({
          sessionSwitcher: { menubarLensEnabled: !(this.config.sessionSwitcher?.menubarLensEnabled !== false) },
        }),
      ),
    ]);

    const presetSelect = el(d, 'select', {
      className: 'fcc-select',
      'aria-label': 'Select Liquid Glass Preset',
      onChange: (e) => this.onPreset?.(e.target.value),
    });
    this._controls.presetSelect = presetSelect;
    const presetBox = el(d, 'div', {}, [
      el(d, 'div', { className: 'fcc-section-label', text: '预设风格' }),
      presetSelect,
    ]);

    const mkSlider = (id, label, min, max, unit, onInput) => {
      const valSpan = el(d, 'span', { className: 'fcc-slider-val', text: '' });
      let pendingVal = null;
      let sliderRaf = 0;
      const flush = () => {
        sliderRaf = 0;
        if (pendingVal !== null) {
          const v = pendingVal;
          pendingVal = null;
          onInput(v, true);
        }
      };
      const input = el(d, 'input', {
        type: 'range',
        className: 'fcc-range',
        min: String(min),
        max: String(max),
        onInput: (e) => {
          const n = Number(e.target.value);
          valSpan.textContent = `${n}${unit}`;
          pendingVal = n;
          if (!sliderRaf) sliderRaf = this.win.requestAnimationFrame(flush);
        },
        onChange: (e) => {
          if (sliderRaf) {
            this.win.cancelAnimationFrame(sliderRaf);
            sliderRaf = 0;
          }
          pendingVal = null;
          const n = Number(e.target.value);
          valSpan.textContent = `${n}${unit}`;
          onInput(n, false);
        },
      });
      this._controls[`slider_${id}`] = { input, valSpan, unit };
      return el(d, 'div', { className: 'fcc-slider-row' }, [
        el(d, 'div', { className: 'fcc-slider-head' }, [
          el(d, 'span', { text: label }),
          valSpan,
        ]),
        input,
      ]);
    };

    const sliders = el(d, 'div', { style: 'display:flex;flex-direction:column;gap:9px;' }, [
      mkSlider('opacity', '玻璃浓度', 0, 100, '%', (v, live) => this.onPatch?.({ material: { opacity: v } }, { liveScrub: live })),
      mkSlider('blur', '背景模糊', 0, 50, 'px', (v, live) => this.onPatch?.({ material: { blur: v } }, { liveScrub: live })),
      mkSlider('maxWidth', '最大宽度', 420, 1400, 'px', (v, live) => this.onPatch?.({ sizing: { maxWidth: v } }, { liveScrub: live })),
      mkSlider('minHeight', '初始高度', 40, 160, 'px', (v, live) => this.onPatch?.({ sizing: { minHeight: v } }, { liveScrub: live })),
    ]);

    const openStudioBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-btn primary',
      text: '完整设置面板',
      onClick: () => this.onOpenStudio?.(),
    });
    const resetBtn = el(d, 'button', {
      type: 'button',
      className: 'fcc-btn',
      text: '默认',
      onClick: () => this.onReset?.(),
    });
    const footerActions = el(d, 'div', { className: 'fcc-footer-actions' }, [openStudioBtn, resetBtn]);

    const body = el(d, 'div', { className: 'fcc-body' }, [
      togglesGrid,
      sidebarToggle,
      globalToggle,
      switcherGrid,
      presetBox,
      sliders,
      footerActions,
    ]);

    this.panelEl = el(d, 'div', { className: 'fcc-panel fcc-hidden' }, [header, body]);
    this.rootEl = el(d, 'div', { className: 'fcc-root', 'data-theme': this.theme }, [
      this.pillEl,
      this.panelEl,
    ]);
    this.shadow.appendChild(this.rootEl);
  }

  _attachDrag(handleEl, onClickWithoutDrag) {
    handleEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest && e.target.closest('.fcc-icon-btn')) return;
      this._dragging = true;
      this._dragMoved = false;
      const cur = this._getCurrentXY();
      this._dragOffset = { x: e.clientX - cur.x, y: e.clientY - cur.y };
      const startX = e.clientX;
      const startY = e.clientY;
      try {
        handleEl.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      const onMove = (ev) => {
        if (!this._dragging) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) {
          this._dragMoved = true;
        }
        if (this._dragMoved) {
          this._pos.x = ev.clientX - this._dragOffset.x;
          this._pos.y = ev.clientY - this._dragOffset.y;
          this._clampAndPosition();
        }
      };

      const onUp = () => {
        if (!this._dragging) return;
        this._dragging = false;
        handleEl.removeEventListener('pointermove', onMove);
        handleEl.removeEventListener('pointerup', onUp);
        handleEl.removeEventListener('pointercancel', onUp);
        if (this._dragMoved) {
          const clamped = this._clampAndPosition();
          this.onPatch?.({ controlCenter: { x: clamped.x, y: clamped.y } });
        } else if (typeof onClickWithoutDrag === 'function') {
          onClickWithoutDrag();
        }
      };

      handleEl.addEventListener('pointermove', onMove);
      handleEl.addEventListener('pointerup', onUp);
      handleEl.addEventListener('pointercancel', onUp);
    });
  }

  _setExpanded(expanded) {
    this.onPatch?.({ controlCenter: { expanded: Boolean(expanded), visible: true } });
  }

  _getCurrentXY() {
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 800;
    const expanded = Boolean(this.config?.controlCenter?.expanded);
    const activeEl = expanded ? this.panelEl : this.pillEl;
    const rect = activeEl?.getBoundingClientRect?.() || { width: expanded ? 296 : 84, height: 30 };
    const w = Math.max(rect.width, expanded ? 296 : 78);
    const h = Math.max(rect.height, 30);
    const hasCustomPos = typeof this.config?.controlCenter?.x === 'number' && typeof this.config?.controlCenter?.y === 'number';
    if (this._dragging || hasCustomPos) {
      const x = typeof this._pos.x === 'number' ? this._pos.x : vw - w - 18;
      const y = typeof this._pos.y === 'number' ? this._pos.y : 68;
      return { x, y };
    }
    return { x: vw - w - 18, y: Math.min(72, Math.max(14, vh - h - 18)) };
  }

  _clampAndPosition() {
    if (!this.rootEl) return { x: 20, y: 20 };
    const vw = this.win.innerWidth || 1280;
    const vh = this.win.innerHeight || 800;
    const expanded = Boolean(this.config?.controlCenter?.expanded);
    const activeEl = expanded ? this.panelEl : this.pillEl;
    const rect = activeEl?.getBoundingClientRect?.() || { width: expanded ? 296 : 84, height: 30 };
    const w = Math.max(rect.width, expanded ? 296 : 78);
    const h = Math.max(rect.height, 30);

    const hasCustomPos = typeof this.config?.controlCenter?.x === 'number' && typeof this.config?.controlCenter?.y === 'number';
    const rawX = this._dragging || hasCustomPos ? (typeof this._pos.x === 'number' ? this._pos.x : vw - w - 18) : vw - w - 18;
    const rawY = this._dragging || hasCustomPos ? (typeof this._pos.y === 'number' ? this._pos.y : 68) : Math.min(72, Math.max(14, vh - h - 18));
    const x = Math.round(Math.min(Math.max(12, rawX), Math.max(12, vw - w - 12)));
    const y = Math.round(Math.min(Math.max(12, rawY), Math.max(12, vh - h - 12)));
    this._pos = { x, y };
    const tf = `translate3d(${x}px, ${y}px, 0)`;
    if (this.rootEl.style.transform !== tf) {
      this.rootEl.style.transform = tf;
    }
    return { x, y };
  }

  update(config, theme = this.theme) {
    this.config = config;
    this.theme = theme;
    if (!this.rootEl) return;

    this.rootEl.setAttribute('data-theme', theme);
    const cc = config.controlCenter || {};
    this.rootEl.classList.toggle('fcc-hidden', cc.visible === false);

    if (typeof cc.x === 'number' && typeof cc.y === 'number' && !this._dragging) {
      this._pos = { x: cc.x, y: cc.y };
    }

    const expanded = Boolean(cc.expanded);
    this.pillEl.classList.toggle('fcc-hidden', expanded);
    this.pillEl.classList.toggle('disabled-state', !config.enabled);
    this.panelEl.classList.toggle('fcc-hidden', !expanded);

    this._controls.toggle_enabled.classList.toggle('active', Boolean(config.enabled));
    this._controls.toggle_glass.classList.toggle('active', Boolean(config.glassEnabled));
    this._controls.toggle_refract.classList.toggle('active', Boolean(config.refraction?.dynamicRefraction));
    this._controls.toggle_sizing.classList.toggle('active', Boolean(config.sizing?.autoExpand));
    this._controls.toggle_sidebar?.classList.toggle('active', config.sidebar?.enabled !== false);
    this._controls.toggle_global?.classList.toggle(
      'active',
      config.globalSurfaces?.conversationStream !== false && config.globalSurfaces?.modalsAndPopovers !== false,
    );
    this._controls.toggle_sw_sb_lens?.classList.toggle('active', config.sessionSwitcher?.sidebarLensEnabled !== false);
    this._controls.toggle_sw_mb_lens?.classList.toggle('active', config.sessionSwitcher?.menubarLensEnabled !== false);

    const presets = getAllPresets(config);
    const sel = this._controls.presetSelect;
    const sig = presets.map((p) => `${p.id}:${p.name}`).join('|');
    if (sel.dataset.sig !== sig) {
      while (sel.firstChild) sel.removeChild(sel.firstChild);
      for (const p of presets) {
        const opt = this.doc.createElement('option');
        opt.value = p.id;
        opt.textContent = p.builtin ? p.name : `Custom · ${p.name}`;
        sel.appendChild(opt);
      }
      sel.dataset.sig = sig;
    }
    sel.value = config.activePresetId || 'apple-dark-glass';

    const syncSlider = (id, val) => {
      const c = this._controls[`slider_${id}`];
      if (!c) return;
      c.input.value = String(val);
      c.valSpan.textContent = `${val}${c.unit}`;
    };
    syncSlider('opacity', config.material.opacity);
    syncSlider('blur', config.material.blur);
    syncSlider('maxWidth', config.sizing.maxWidth);
    syncSlider('minHeight', config.sizing.minHeight);

    const posKey = `${expanded ? 1 : 0}:${cc.visible === false ? 0 : 1}:${cc.x ?? 'a'}:${cc.y ?? 'a'}:${this.win.innerWidth || 0}:${this.win.innerHeight || 0}`;
    if (posKey !== this._lastPosKey && !this._clampRaf) {
      this._lastPosKey = posKey;
      this._clampRaf = this.win.requestAnimationFrame(() => {
        this._clampRaf = 0;
        this._clampAndPosition();
      });
    }
  }

  destroy() {
    if (this._clampRaf) {
      this.win.cancelAnimationFrame(this._clampRaf);
      this._clampRaf = 0;
    }
    this._abort.abort();
    if (this.hostEl && this.hostEl.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
    }
    this.hostEl = null;
    this.shadow = null;
    this.rootEl = null;
  }
}
