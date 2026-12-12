// Complete Apple Liquid Glass Settings Studio Frontend (PART 07 & PART 08).
// Restrained neutral Apple industrial design (zero neon, zero emojis).
// Every slider in Material, Refraction, Sizing, and Animation drives immediate visible feedback
// in BOTH the Studio live preview stage AND the attached Antigravity host window!

import { DEFAULT_CONFIG, DOM_IDS, mergeConfigPatch, sanitizeConfig } from '../shared/schema.mjs';
import { BUILTIN_PRESETS, getAllPresets } from '../shared/presets.mjs';
import { clamp, computeGlassTokens } from '../core/glass-tokens.mjs';
import { buildHostLiquidGlassCss } from '../core/glass-styles.mjs';
import {
  DynamicLightController,
  EnvironmentSampler,
  SvgRefractionFilterHost,
  detectOpticalCapabilities,
} from '../core/refraction-engine.mjs';
import { AdaptiveSizingController } from '../core/sizing-engine.mjs';
import { LiquidDragStretchController } from '../core/liquid-physics.mjs';
import { NativeLiquidLensTrack } from '../core/native-liquid-lens.mjs';
import { buildSessionLists } from '../core/session-manager.mjs';
import { SessionSwitcherController } from '../ui/session-switcher.mjs';

const NAV_SECTIONS = [
  { id: 'overview', title: '总览', desc: '全局状态、输入框与左侧边栏核心开关及内置预设快速切换。' },
  { id: 'material', title: '玻璃材质', desc: '调节光学浓度、高斯模糊、曲面折射、饱和度、亮度、边棱与阴影（输入框与侧栏共享）。' },
  { id: 'refraction', title: '动态折射', desc: '局部环境色彩感知、透镜曲率折射、高光方向角度与光标光泽反射。' },
  { id: 'sizing', title: '输入框尺寸', desc: '内容高度自适应、最小/最大宽高、内边距、字号、按钮尺寸与底部悬浮间距。' },
  { id: 'sidebar', title: '左侧边栏', desc: '将与输入框同款的 Apple Liquid Glass 应用于左侧栏面板、导航、空闲列表与激活胶囊。' },
  { id: 'global-surfaces', title: '全局界面', desc: '覆盖对话气泡、代码块、表格、命令面板 FastPick、弹窗/气泡/通知、右侧工作台与插件市场等全局液态玻璃。' },
  { id: 'session-switcher', title: '会话切换器', desc: '顶部与底部液态玻璃会话胶囊、拖动拉伸、惯性滑动、磁吸定位、融合与自定义排序。' },
  { id: 'animation', title: '动画效果', desc: '悬停微抬、聚焦景深、发送回弹、多行圆角过渡及动画速度与幅度。' },
  { id: 'theme', title: '主题设置', desc: '自动/浅色/深色光学环境匹配与悬浮控制中心位置管理。' },
  { id: 'presets', title: '预设管理', desc: '6 套苹果原厂风格预设，支持自定义预设创建、改名、删除与 JSON 导入导出。' },
  { id: 'advanced', title: '高级设置', desc: '三档渲染性能模式、动态减弱、Antigravity 宿主连接与恢复出厂默认值。' },
];

const SIM_STATES = [
  { id: 'default', label: '默认' },
  { id: 'hover', label: '悬停' },
  { id: 'focus', label: '聚焦' },
  { id: 'single', label: '单行' },
  { id: 'multi', label: '多行' },
  { id: 'dark', label: '暗色' },
  { id: 'light', label: '浅色' },
];

const boot = window.__LGC_SIDECAR_BOOT__ || {};
const TOKEN = boot.token || new URLSearchParams(window.location.search).get('token') || '';

function h(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = String(v);
    else if (k === 'style' && typeof v === 'string') node.style.cssText = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const ch of children) {
    if (ch === null || ch === undefined) continue;
    node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return node;
}

function makeBrandIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 18 18');
  svg.setAttribute('width', '15');
  svg.setAttribute('height', '15');
  svg.setAttribute('fill', 'none');
  const rect = document.createElementNS(ns, 'rect');
  rect.setAttribute('x', '2');
  rect.setAttribute('y', '4.5');
  rect.setAttribute('width', '14');
  rect.setAttribute('height', '9');
  rect.setAttribute('rx', '4.5');
  rect.setAttribute('stroke', 'currentColor');
  rect.setAttribute('stroke-width', '1.4');
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('cx', '11.8');
  dot.setAttribute('cy', '9');
  dot.setAttribute('r', '2');
  dot.setAttribute('fill', 'currentColor');
  svg.append(rect, dot);
  return svg;
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (TOKEN) headers['X-Sidecar-Token'] = TOKEN;
  if (options.body && typeof options.body !== 'string') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }
  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

class LiquidGlassStudioApp {
  constructor() {
    this.config = sanitizeConfig(DEFAULT_CONFIG);
    this.status = { cdp: { connected: false, port: 9339, attachedTargets: 0 } };
    this.activeSection = 'overview';
    this.simEnv = 'dark';
    this.simMode = 'default';
    this.capabilities = detectOpticalCapabilities(window);

    this.svgHost = new SvgRefractionFilterHost(document);
    this.envSampler = new EnvironmentSampler(window, document);
    this.previewSizing = null;
    this.previewLight = null;
    this._saveTimer = 0;
    this._toastTimer = 0;
    this._animDemoTimer = 0;

    this._mountHostStyles();
    this._buildLayout();
    this._bindLivePreview();
    this._loadInitial();
  }

  _mountHostStyles() {
    let style = document.getElementById(DOM_IDS.styleTag);
    if (!style) {
      style = document.createElement('style');
      style.id = DOM_IDS.styleTag;
      style.textContent = buildHostLiquidGlassCss();
      document.head.appendChild(style);
    }
    document.documentElement.setAttribute(DOM_IDS.attrActive, '1');
  }

  _toast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2000);
  }

  _buildLayout() {
    const root = document.getElementById('app');
    root.setAttribute('data-agy-lgc-studio-root', '1');
    root.textContent = '';

    this.statusDot = h('span', { className: 'status-dot' });
    this.statusLabel = h('span', { text: '已启用' });
    const statusPill = h('div', { className: 'pill-badge' }, [this.statusDot, this.statusLabel]);

    const workbenchBtn = h('button', {
      type: 'button',
      className: 'st-btn',
      text: '在浏览器打开模拟台',
      onClick: async () => {
        try {
          const res = await apiFetch('/api/open-workbench', { method: 'POST', body: {} });
          if (res.ok) {
            this._toast('已在系统浏览器打开完整对话模拟台');
            return;
          }
        } catch {
          /* fallback to window.open */
        }
        const q = TOKEN ? `?token=${encodeURIComponent(TOKEN)}` : '';
        window.open(`/workbench${q}`, '_blank', 'noopener');
      },
    });

    const attachBtn = h('button', {
      type: 'button',
      className: 'st-btn primary',
      text: '同步至 Antigravity',
      onClick: () => this._attachHost(true),
    });

    const topbar = h('header', { className: 'studio-topbar' }, [
      h('div', { className: 'brand' }, [
        h('div', { className: 'brand-mark' }, [makeBrandIcon()]),
        h('div', {}, [
          h('div', { className: 'brand-title', text: 'Liquid Glass' }),
          h('div', { className: 'brand-sub', text: `Liquid Glass Studio · v${boot.version || '2.0.0'}` }),
        ]),
      ]),
      h('div', { className: 'topbar-actions' }, [statusPill, workbenchBtn, attachBtn]),
    ]);

    this.navEl = h('nav', { className: 'glass-pane nav-pane', 'aria-label': 'Settings Navigation' });
    this._renderNav();

    this.simBar = h('div', { className: 'sim-pills' });
    this._renderSimPills();

    // Subtle architectural reference content positioned right behind the floating glass composer!
    this.previewScroll = h('div', { className: 'preview-scroll', 'data-lgc-scroll-viewport': '1' }, [
      h('div', { className: 'chat-msg user', text: '将聊天输入框升级为克制、温润、高透光层次的 Apple Liquid Glass 组件。' }),
      h('div', { className: 'chat-msg ai' }, [
        h('div', { text: '已采用单通道链式光学滤镜：先经边缘曲面透镜折射，再叠加高斯柔焦与自然光感调节。上下滚动此对话流，可直接观察文字与材质块穿过玻璃后方时的真实光学折射。' }),
        h('pre', { className: 'chat-code', text: 'backdrop-filter: url(#agy-lgc-refract-filter) blur(28px) saturate(150%);\n/* Specular 1px Fresnel rim + 5-point localized environment sampling */' }),
      ]),
      h('div', { className: 'optics-reference-card' }, [
        h('div', { className: 'optics-swatch-tile warm' }, [
          h('strong', { text: 'Warm Stone' }),
          h('div', { text: '暖砂石色阶 · 检验低饱和环境染色与磨砂柔和度' }),
        ]),
        h('div', { className: 'optics-swatch-tile stone' }, [
          h('strong', { text: 'Brushed Slate' }),
          h('div', { text: '拉丝岩灰色阶 · 检验边缘透镜弯曲折射与字体对比度' }),
        ]),
        h('div', { className: 'optics-swatch-tile sage' }, [
          h('strong', { text: 'Muted Sage' }),
          h('div', { text: '静谧鼠尾草 · 检验三区局部色彩采样与通透度曲线' }),
        ]),
      ]),
      h('div', { className: 'chat-msg user', text: '拖动右侧「玻璃浓度」「背景模糊半径」「曲面折射强度」与「最大宽度」滑块，实时观察下方悬浮玻璃的变化。' }),
      h('div', { className: 'chat-msg ai' }, [
        h('div', { text: '当前这段对话内容正位于悬浮玻璃输入框后方，你可以清晰观察到文字边缘在圆角透镜处的折射弯曲，以及背景柔焦层次随滑块实时响应。' }),
        h('pre', { className: 'chat-code', text: 'const glass = { opacity: 34, blur: 28, refraction: 52, radius: 24 };\n// Every parameter updates live in < 16ms across Studio & Antigravity' }),
      ]),
      h('div', { className: 'chat-msg ai', text: '继续向下滚动或在此处直接输入多行内容，体验平滑自适应伸缩与内部滚动过渡。' }),
    ]);

    this.previewTextarea = h('textarea', {
      className: 'preview-textarea',
      rows: '1',
      placeholder: '在此直接输入文字体验液态玻璃与高度自适应… (Enter 发送 / Shift+Enter 换行)',
      'data-agy-lgc-editor': '1',
      'aria-label': 'Preview Liquid Glass Composer',
    });

    this.previewSendBtn = h('button', {
      type: 'button',
      title: '发送消息',
      'data-agy-lgc-send': '1',
      text: '↑',
      onClick: () => this._handlePreviewSend(),
    });

    this.previewAttachBtn = h('button', {
      type: 'button',
      className: 'preview-chip-btn',
      'data-agy-lgc-attach': '1',
      text: '+ 上下文',
      onClick: () => this._toast('原生附件与上下文菜单完整保留'),
    });

    this.previewModelBtn = h('button', {
      type: 'button',
      className: 'preview-chip-btn',
      'data-agy-lgc-attach': '1',
      text: 'Gemini 4 Pro',
      onClick: () => this._toast('原生模型选择器完整保留'),
    });

    this.previewComposer = h('div', {
      'data-agy-lgc-composer': '1',
      'data-testid': 'studio-preview-composer',
    }, [
      h('div', { className: 'agy-lgc-light-layer', 'aria-hidden': 'true' }),
      h('div', { className: 'agy-lgc-rim-layer', 'aria-hidden': 'true' }),
      h('div', { className: 'preview-composer-inner' }, [
        this.previewTextarea,
        h('div', { className: 'preview-footer-row', 'data-agy-lgc-footer': '1' }, [
          h('div', { className: 'preview-footer-left' }, [this.previewAttachBtn, this.previewModelBtn]),
          this.previewSendBtn,
        ]),
      ]),
    ]);

    this.previewSidebar = h('aside', {
      className: 'preview-sidebar-card',
      'data-agy-lgc-sidebar': '1',
    }, [
      h('div', { className: 'agy-lgc-light-layer', 'aria-hidden': 'true' }),
      h('div', { className: 'agy-lgc-rim-layer', 'aria-hidden': 'true' }),
      h('div', { className: 'preview-sb-icons' }, [
        h('button', { type: 'button', className: 'preview-sb-ico', text: '✦', 'data-testid': 'sidebar-toggle', style: 'background:transparent;border:0;color:inherit;' }),
        h('button', { type: 'button', className: 'preview-sb-ico', text: '←', style: 'background:transparent;border:0;color:inherit;' }),
        h('button', { type: 'button', className: 'preview-sb-ico', text: '⌕', 'data-testid': 'sidebar-search-button', style: 'background:transparent;border:0;color:inherit;' }),
      ]),
      h('div', { className: 'preview-sb-nav', 'data-agy-lgc-sidebar-nav': '1' }, [
        h('a', { href: '#new', className: 'preview-sb-nav-row', 'data-testid': 'new-conversation-button', onClick: (e) => e.preventDefault() }, [
          h('span', { text: '新建会话' }),
          h('kbd', { className: 'preview-sb-kbd', text: 'Ctrl+N' }),
        ]),
        h('button', { type: 'button', className: 'preview-sb-nav-row', text: '自动化' }),
        h('button', { type: 'button', className: 'preview-sb-nav-row', text: '插件' }),
        h('button', { type: 'button', className: 'preview-sb-nav-row', text: '详细上下文' }),
      ]),
      h('div', { className: 'h-px', style: 'height:1px;margin:2px 0;' }),
      h('div', { className: 'preview-sb-sec', 'data-sidebar-section-drop-id': 'idle' }, [
        h('span', { text: '空闲' }),
        h('span', { text: '+' }),
      ]),
      h('div', { className: 'preview-sb-rows', 'data-agy-lgc-sidebar-list': '1' }, [
        h('div', {
          className: 'preview-sb-row',
          'data-testid': 'conversation-row-sidebar',
          'data-selected': 'true',
        }, [
          h('span', { className: 'preview-sb-row-title', text: 'Liquid Glass Chat Input...' }),
          h('span', { className: 'preview-sb-row-time', text: '8m' }),
        ]),
        h('div', { className: 'preview-sb-row', 'data-testid': 'conversation-row-sidebar', 'data-selected': 'false' }, [
          h('span', { className: 'preview-sb-row-title', text: 'Aether OS Spatial Desk...' }),
          h('span', { className: 'preview-sb-row-time', text: '43m' }),
        ]),
        h('div', { className: 'preview-sb-row', 'data-testid': 'conversation-row-sidebar', 'data-selected': 'false' }, [
          h('span', { className: 'preview-sb-row-title', text: 'Nova Shutdown App' }),
          h('span', { className: 'preview-sb-row-time', text: '9h' }),
        ]),
        h('div', { className: 'preview-sb-row', 'data-testid': 'conversation-row-sidebar', 'data-selected': 'false' }, [
          h('span', { className: 'preview-sb-row-title', text: 'General Greeting' }),
          h('span', { className: 'preview-sb-row-time', text: '13h' }),
        ]),
        h('button', {
          type: 'button',
          className: 'preview-sb-nav-row',
          style: 'opacity:0.65;margin-top:auto;',
          text: '收起',
        }),
      ]),
    ]);

    this.previewChatCol = h('div', { className: 'preview-chat-col' }, [
      this.previewScroll,
      h('div', { className: 'preview-composer-dock' }, [this.previewComposer]),
    ]);

    this.previewStage = h('div', { className: 'preview-stage', 'data-env': this.simEnv, 'data-testid': 'sidebar-split' }, [
      h('div', { className: 'preview-sidebar-shell', 'data-agy-lgc-sidebar-shell': '1' }, [this.previewSidebar]),
      this.previewChatCol,
    ]);

    this.telemetryEl = h('div', { className: 'preview-telemetry' });

    const previewPane = h('section', { className: 'glass-pane preview-pane' }, [
      h('div', { className: 'preview-toolbar' }, [
        h('span', { style: 'font-size:12px;font-weight:620;', text: '实时光学预览' }),
        this.simBar,
      ]),
      this.previewStage,
      this.telemetryEl,
    ]);

    this.inspectorEl = h('aside', { className: 'glass-pane inspector-pane' });
    this._renderInspector();

    this.toastEl = h('div', { className: 'toast', role: 'status' });

    const shell = h('div', { className: 'studio-shell' }, [
      topbar,
      h('main', { className: 'studio-main' }, [this.navEl, previewPane, this.inspectorEl]),
      this.toastEl,
    ]);

    root.appendChild(shell);

    // Position scroll so textured messages & material swatches sit right behind the floating glass composer!
    requestAnimationFrame(() => {
      this.previewScroll.scrollTop = Math.max(0, Math.round((this.previewScroll.scrollHeight - this.previewScroll.clientHeight) * 0.62));
      this._refreshPreviewOptics();
    });
  }

  _bindLivePreview() {
    this.previewSizing = new AdaptiveSizingController({
      composerEl: this.previewComposer,
      editorEl: this.previewTextarea,
      footerEl: this.previewComposer.querySelector('[data-agy-lgc-footer="1"]'),
      columnEl: this.previewChatCol,
      win: window,
      doc: document,
    });
    this.previewLight = new DynamicLightController(this.previewComposer, window);
    this._previewDragLevels = new Map();
    this._previewBaseRefractScale = 0;
    this._previewBevelRatio = 0.16;
    const onMotion = (key) => (level) => this._handlePreviewDragRefraction(key, level);

    this.previewSidebarLight = new LiquidDragStretchController({
      hitTarget: this.previewSidebar,
      visualTargets: [this.previewSidebar],
      win: window,
      maxTravel: 12,
      maxStretch: 0.075,
      stretchGain: 0.00011,
      stiffness: 310,
      damping: 20,
      shouldIgnoreStart: (ev) =>
        Boolean(ev?.target?.closest?.('[data-testid="conversation-row-sidebar"], .preview-sb-nav-row, button, a, input')),
      onMotion: onMotion('sidebar'),
    });

    this.previewSidebarDragCtrls = [];
    for (const el of this.previewSidebar.querySelectorAll('.preview-sb-nav-row')) {
      el.setAttribute('data-agy-lgc-drag-item', '1');
      this.previewSidebarDragCtrls.push(
        new LiquidDragStretchController({
          hitTarget: el,
          visualTargets: [el],
          win: window,
          maxTravel: 20,
          maxStretch: 0.18,
          stretchGain: 0.00024,
          stiffness: 340,
          damping: 22,
          onMotion: onMotion(el),
        }),
      );
    }

    const previewRowsHost = this.previewSidebar.querySelector('[data-agy-lgc-sidebar-list="1"]');
    this.previewSidebarLens = previewRowsHost
      ? new NativeLiquidLensTrack({
          doc: document,
          win: window,
          containerEl: previewRowsHost,
          axis: 'vertical',
          getItems: () =>
            Array.from(previewRowsHost.querySelectorAll('[data-testid="conversation-row-sidebar"]')).map((el, idx) => ({
              id: `conv-${idx + 1}`,
              el,
              isActive: el.getAttribute('data-selected') === 'true',
            })),
          onActivateItem: (winner) => {
            if (!winner) return;
            this._previewActiveConvId = winner.id;
            const rows = previewRowsHost.querySelectorAll('[data-testid="conversation-row-sidebar"]');
            rows.forEach((r, idx) => r.setAttribute('data-selected', `conv-${idx + 1}` === winner.id ? 'true' : 'false'));
            this._refreshPreviewOptics();
            this._toast('拖动液态胶囊已切换会话');
          },
          onMotion: onMotion('preview-sb-lens'),
        })
      : null;

    this._previewActiveConvId = 'conv-1';
    this._previewMockSessions = [
      { id: 'conv-1', title: 'Liquid Glass Chat Input', timeLabel: '8m', group: 'running', groupLabel: '正在运行', isRunning: true, isNativePinned: true, snippet: '已升级为可拖动液态玻璃会话胶囊' },
      { id: 'conv-2', title: 'Aether OS Spatial Desk', timeLabel: '43m', group: 'idle', groupLabel: '空闲会话', isRunning: false, isNativePinned: true, snippet: '空间桌面视窗与材质系统' },
      { id: 'conv-3', title: 'Nova Shutdown App', timeLabel: '9h', group: 'idle', groupLabel: '空闲会话', isRunning: false, isNativePinned: false, snippet: '系统关机交互原型' },
      { id: 'conv-4', title: 'General Greeting', timeLabel: '13h', group: 'history', groupLabel: '历史会话', isRunning: false, isNativePinned: false, snippet: '通用对话历史记录' },
    ];
    this.previewSwitcher = new SessionSwitcherController({
      win: window,
      doc: document,
      anchorEl: this.previewChatCol,
      onSwitch: (id) => {
        this._previewActiveConvId = id;
        const rows = this.previewSidebar.querySelectorAll('[data-testid="conversation-row-sidebar"]');
        rows.forEach((r, idx) => {
          const rid = `conv-${idx + 1}`;
          r.setAttribute('data-selected', rid === id ? 'true' : 'false');
        });
        this._refreshPreviewOptics();
        this._toast('已切换到预览会话');
      },
      onToggleFavorite: (id) => {
        const curFavs = Array.isArray(this.config.sessionSwitcher?.favoriteIds) ? this.config.sessionSwitcher.favoriteIds : [];
        const nextFavs = curFavs.includes(id) ? curFavs.filter((f) => f !== id) : [id, ...curFavs];
        this._patch({ sessionSwitcher: { favoriteIds: nextFavs } });
      },
      onReorder: (orderIds) => this._patch({ sessionSwitcher: { customOrder: orderIds } }),
      onToggleReorderMode: () =>
        this._patch({ sessionSwitcher: { reorderMode: !this.config.sessionSwitcher?.reorderMode } }, { rerenderInspector: true }),
    });

    this.previewTextarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        this._handlePreviewSend();
      }
    });

    let scrollT = 0;
    this.previewScroll.addEventListener(
      'scroll',
      () => {
        if (scrollT) return;
        scrollT = setTimeout(() => {
          scrollT = 0;
          this._refreshPreviewOptics();
        }, 80);
      },
      { passive: true },
    );

    window.addEventListener('resize', () => this._refreshPreviewOptics(), { passive: true });
  }

  _handlePreviewSend() {
    const val = this.previewTextarea.value.trim();
    if (!val) return;
    const bubble = h('div', { className: 'chat-msg user', text: val });
    this.previewScroll.appendChild(bubble);
    this.previewScroll.scrollTop = this.previewScroll.scrollHeight;
    this.previewTextarea.value = '';
    this.previewSizing.triggerSendPulse();
    this.previewSizing.measureNow();
    this._refreshPreviewOptics();
  }

  _previewAnimationFeedback(kind = 'send') {
    clearTimeout(this._animDemoTimer);
    if (kind === 'hover') {
      this.previewComposer.classList.add('sim-force-hover');
      this._animDemoTimer = setTimeout(() => this.previewComposer.classList.remove('sim-force-hover'), 650);
    } else if (kind === 'focus') {
      this.previewComposer.setAttribute(DOM_IDS.attrFocused, '1');
      this._animDemoTimer = setTimeout(() => {
        if (this.simMode !== 'focus') this.previewComposer.removeAttribute(DOM_IDS.attrFocused);
      }, 700);
    } else {
      this.previewSizing?.triggerSendPulse();
    }
  }

  _renderNav() {
    this.navEl.textContent = '';
    for (const sec of NAV_SECTIONS) {
      const btn = h('button', {
        type: 'button',
        className: `nav-item${this.activeSection === sec.id ? ' active' : ''}`,
        'data-nav-id': sec.id,
        onClick: () => {
          this.activeSection = sec.id;
          this._renderNav();
          this._renderInspector();
        },
      }, [
        h('span', { className: 'nav-dot' }),
        h('span', { text: sec.title }),
      ]);
      this.navEl.appendChild(btn);
    }
  }

  _renderSimPills() {
    this.simBar.textContent = '';
    for (const st of SIM_STATES) {
      const isEnvBtn = st.id === 'dark' || st.id === 'light';
      const isActive = isEnvBtn ? this.simEnv === st.id : this.simMode === st.id;
      const btn = h('button', {
        type: 'button',
        className: `sim-pill${isActive ? ' active' : ''}`,
        'data-sim-id': st.id,
        text: st.label,
        onClick: () => this._applySimState(st.id),
      });
      this.simBar.appendChild(btn);
    }
  }

  _applySimState(id) {
    if (id === 'dark' || id === 'light') {
      this.simEnv = id;
      this.previewStage.setAttribute('data-env', id);
      document.documentElement.setAttribute('data-studio-theme', id);
      this._renderSimPills();
      this._refreshPreviewOptics();
      return;
    }

    this.simMode = id;
    this.previewComposer.classList.remove('sim-force-hover');
    this.previewComposer.removeAttribute(DOM_IDS.attrFocused);

    if (id === 'default') {
      this.previewTextarea.value = '';
    } else if (id === 'hover') {
      this.previewComposer.classList.add('sim-force-hover');
    } else if (id === 'focus') {
      this.previewComposer.setAttribute(DOM_IDS.attrFocused, '1');
      this.previewTextarea.focus();
    } else if (id === 'single') {
      this.previewTextarea.value = '追求苹果原生系统组件的通透光学质感与自然空间层次。';
    } else if (id === 'multi') {
      this.previewTextarea.value =
        '第一行：Apple Liquid Glass 悬浮式圆角光学玻璃输入框。\n第二行：单通道链式 SVG 边缘透镜折射与背景柔焦。\n第三行：随输入行数平滑自适应增高，超出上限后切换内部滚动。\n第四行：删除文字或发送后平滑收缩回初始精简高度。';
    }
    this._renderSimPills();
    this.previewSizing.measureNow();
    this._refreshPreviewOptics();
  }

  async _loadInitial() {
    try {
      const [cfgRes, stRes] = await Promise.all([apiFetch('/api/config'), apiFetch('/api/status')]);
      if (cfgRes.config) this.config = sanitizeConfig(cfgRes.config);
      this.status = stRes;
    } catch {
      /* offline fallback */
    }
    this._syncUiAll();
    this._connectEvents();
  }

  _connectEvents() {
    try {
      const url = TOKEN ? `/api/events?token=${encodeURIComponent(TOKEN)}` : '/api/events';
      const sse = new EventSource(url);
      sse.addEventListener('config', (evt) => {
        try {
          const incoming = JSON.parse(evt.data);
          this.config = sanitizeConfig(incoming, this.config);
          this._syncUiAll({ preserveInputFocus: true });
        } catch {
          /* ignore */
        }
      });
    } catch {
      /* ignore */
    }
  }

  _patch(patch, { rerenderInspector = false, demoAnim = '' } = {}) {
    this.config = mergeConfigPatch(this.config, patch);
    this._refreshPreviewOptics();
    this._updateTopbarStatus();
    if (demoAnim) this._previewAnimationFeedback(demoAnim);
    if (rerenderInspector) this._renderInspector();

    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      apiFetch('/api/config', { method: 'POST', body: this.config }).catch(() => {});
    }, 45);
  }

  async _applyPreset(presetId) {
    try {
      const res = await apiFetch('/api/presets/apply', { method: 'POST', body: { presetId } });
      if (res.config) {
        this.config = sanitizeConfig(res.config);
        if (presetId === 'apple-light-glass') {
          this.simEnv = 'light';
          this.previewStage.setAttribute('data-env', 'light');
        } else if (presetId === 'apple-dark-glass') {
          this.simEnv = 'dark';
          this.previewStage.setAttribute('data-env', 'dark');
        }
        this._renderSimPills();
        this._syncUiAll();
        this._toast(`已切换预设：${presetId}`);
      }
    } catch (err) {
      this._toast(`切换失败：${err.message}`);
    }
  }

  async _resetDefaults() {
    try {
      const res = await apiFetch('/api/config/reset', { method: 'POST', body: {} });
      if (res.config) {
        this.config = sanitizeConfig(res.config);
        this._syncUiAll();
        this._toast('已恢复默认配置');
      }
    } catch (err) {
      this._toast(`重置失败：${err.message}`);
    }
  }

  async _attachHost(forceReload = false) {
    try {
      const res = await apiFetch('/api/host/attach', { method: 'POST', body: { forceReload } });
      this.status.cdp = res.cdp;
      if (this.activeSection === 'advanced') this._renderInspector();
      if (res.cdp?.attachedTargets > 0) {
        this._toast(`已实时同步至 Antigravity 主窗口 (${res.cdp.attachedTargets})`);
      } else {
        this._toast(res.cdp?.lastError || '未检测到开启调试端口的 Antigravity 窗口');
      }
    } catch (err) {
      this._toast(`连接失败：${err.message}`);
    }
  }

  async _detachHost() {
    try {
      const res = await apiFetch('/api/host/detach', { method: 'POST', body: {} });
      this.status.cdp = res.cdp;
      if (this.activeSection === 'advanced') this._renderInspector();
      this._toast('已卸载并恢复 Antigravity 原生输入框');
    } catch (err) {
      this._toast(`卸载失败：${err.message}`);
    }
  }

  _handlePreviewDragRefraction(key, level) {
    if (!this._previewDragLevels) this._previewDragLevels = new Map();
    if (level <= 0.001) this._previewDragLevels.delete(key);
    else this._previewDragLevels.set(key, level);
    let peak = 0;
    for (const v of this._previewDragLevels.values()) {
      if (v > peak) peak = v;
    }
    const boost = (this.config?.sidebar?.dragRefractionBoost ?? 120) / 100;
    const baseScale = this._previewBaseRefractScale || 0;
    const effPeak = peak < 0.08 ? 0 : peak;
    const dynScale = baseScale + effPeak * 26 * boost;
    const now = performance.now();
    const prevScale = this._lastPreviewDynScale ?? baseScale;
    if (effPeak > 0 && Math.abs(dynScale - prevScale) < 2 && now - (this._lastPreviewDispTs || 0) < 55) {
      return;
    }
    if (dynScale === prevScale) return;
    this._lastPreviewDynScale = dynScale;
    this._lastPreviewDispTs = now;
    if (baseScale > 0 || effPeak > 0.01) {
      this.svgHost.ensureMounted(dynScale, this._previewBevelRatio || 0.16);
    } else {
      this.svgHost.setScale(0);
    }
  }

  _updateTopbarStatus() {
    const on = Boolean(this.config.enabled);
    this.statusDot.classList.toggle('off', !on);
    this.statusLabel.textContent = on
      ? `已启用 · ${this.config.activePresetId}`
      : '已停用';
  }

  _refreshPreviewOptics() {
    const cfg = this.config;
    const html = document.documentElement;
    html.setAttribute(DOM_IDS.attrActive, cfg.enabled ? '1' : '0');

    const sampled = cfg.refraction.environmentAware
      ? this.envSampler.sampleBehind(this.previewComposer)
      : { detectedTheme: this.simEnv, source: 'static' };
    sampled.detectedTheme = this.simEnv;

    const computed = computeGlassTokens(cfg, sampled, this.capabilities);

    html.setAttribute(DOM_IDS.attrTheme, computed.theme);
    html.setAttribute(DOM_IDS.attrPerf, computed.perf.tier);
    html.setAttribute('data-agy-lgc-flow', computed.perf.enableEdgeFlow ? '1' : '0');
    html.setAttribute('data-agy-lgc-reduced-motion', computed.perf.reduceMotion ? '1' : '0');
    html.setAttribute(DOM_IDS.attrSidebarFloating, cfg.sidebar?.floatingInset !== false ? '1' : '0');
    html.setAttribute(DOM_IDS.attrSidebarRows, cfg.sidebar?.rowGlassHighlight !== false ? '1' : '0');
    html.setAttribute('data-studio-theme', this.simEnv);

    const sbDragEnabled =
      cfg.enabled &&
      cfg.sidebar?.enabled !== false &&
      cfg.sidebar?.dragStretchEnabled !== false &&
      !computed.perf.reduceMotion;
    const sbDragScale = (cfg.sidebar?.dragStretchIntensity ?? 115) / 100;
    const baseAngle = cfg.refraction?.highlightAngle ?? 135;

    if (this.previewSidebar) {
      const sbEnabled = cfg.enabled && cfg.sidebar?.enabled !== false;
      if (sbEnabled) {
        this.previewSidebar.setAttribute(DOM_IDS.attrSidebarPanel, '1');
        // Tier 2 Glass on Secondary Sidebar Panel (distinct blur & opacity from Tier 1 Composer)
        this.previewSidebar.style.backdropFilter = computed.vars['--lgc-g2-backdrop'];
        this.previewSidebar.style.webkitBackdropFilter = computed.vars['--lgc-g2-backdrop'];
      } else {
        this.previewSidebar.removeAttribute(DOM_IDS.attrSidebarPanel);
        this.previewSidebar.style.backdropFilter = 'none';
        this.previewSidebar.style.webkitBackdropFilter = 'none';
      }
      this.previewSidebarLight?.setOptions({
        enabled: sbDragEnabled,
        intensityScale: sbDragScale,
        baseLightAngle: baseAngle,
      });
      for (const ctrl of this.previewSidebarDragCtrls || []) {
        ctrl.setOptions({ enabled: sbDragEnabled, intensityScale: sbDragScale, baseLightAngle: baseAngle });
      }
    }

    this._previewBaseRefractScale = computed.perf.enableSvgRefraction ? computed.refractScale : 0;
    this._previewBevelRatio = computed.bevelRatio;
    if (computed.perf.enableSvgRefraction && computed.refractScale > 0) {
      const ok = this.svgHost.ensureMounted(computed.refractScale, computed.bevelRatio);
      html.setAttribute('data-agy-lgc-svg-refract', ok ? '1' : '0');
    } else {
      html.setAttribute('data-agy-lgc-svg-refract', '0');
      this.svgHost.setScale(0);
    }

    if (this.previewSwitcher && this._previewMockSessions) {
      const annotated = this._previewMockSessions.map((s) => ({
        ...s,
        isSelected: s.id === this._previewActiveConvId,
      }));
      const lists = buildSessionLists(annotated, cfg.sessionSwitcher || {});
      this.previewSwitcher.update(cfg, computed.theme, lists);
    }

    const swCfg = cfg.sessionSwitcher || {};
    const sbLensOn = cfg.enabled && cfg.sidebar?.enabled !== false && swCfg.sidebarLensEnabled !== false;
    html.setAttribute(DOM_IDS.attrSidebarLens, sbLensOn ? '1' : '0');
    this.previewSidebarLens?.setOptions({
      enabled: sbLensOn,
      physics: {
        stretchIntensity: swCfg.stretchIntensity ?? 115,
        inertiaIntensity: swCfg.inertiaIntensity ?? 105,
        magneticStrength: swCfg.magneticStrength ?? 115,
        reboundSpeed: swCfg.reboundSpeed ?? 115,
        refractionStrength: swCfg.refractionStrength ?? 58,
      },
    });
    this.previewSidebarLens?.syncSlots(false);

    for (const [k, v] of Object.entries(computed.vars)) {
      this.previewComposer.style.setProperty(k, v);
      html.style.setProperty(k, v);
    }

    // Force Blink backdrop-filter invalidation so blur/saturation/refraction update every frame
    this.previewComposer.style.backdropFilter = cfg.enabled ? computed.vars['--lgc-backdrop-filter'] : 'none';
    this.previewComposer.style.webkitBackdropFilter = cfg.enabled ? computed.vars['--lgc-backdrop-filter'] : 'none';

    this.previewLight?.setEnabled(computed.perf.enableMouseLight);
    const dims = this.previewSizing?.updateConfig(cfg) || this.previewSizing?.measureNow();

    // Proportional preview width mapping when Studio chat column is narrower than desktop
    const stageW = Math.max(260, (this.previewChatCol?.clientWidth || this.previewStage?.clientWidth || 620) - 32);
    const scaleRatio = stageW < 1000 ? stageW / 1080 : 1;
    const previewW = Math.round(
      clamp(
        cfg.sizing.maxWidth * scaleRatio,
        Math.min(stageW, Math.max(220, cfg.sizing.minWidth * scaleRatio)),
        stageW,
      ),
    );
    this.previewComposer.style.setProperty('--lgc-max-width', `${previewW}px`);
    this.previewComposer.style.setProperty('--lgc-effective-max-width', `${stageW}px`);

    const rgb = computed.env.avgRgb;
    const sw = h('span', {
      className: 'swatch',
      style: `background:rgb(${rgb[0]},${rgb[1]},${rgb[2]})`,
    });
    this.telemetryEl.textContent = '';
    this.telemetryEl.appendChild(
      h('span', {}, [sw, `采样 RGB(${rgb.join(', ')}) · 亮度 ${(computed.env.luma * 100).toFixed(0)}%`]),
    );
    this.telemetryEl.appendChild(
      h('span', {
        text: `目标宽度 ${cfg.sizing.maxWidth}px · 高度 ${dims?.composerHeight || cfg.sizing.minHeight}px · 透镜折射 ${computed.refractScale} · ${computed.perf.tier}`,
      }),
    );
  }

  _syncUiAll({ preserveInputFocus = false } = {}) {
    this._updateTopbarStatus();
    this._refreshPreviewOptics();
    if (!preserveInputFocus || !this.inspectorEl.contains(document.activeElement)) {
      this._renderInspector();
    }
  }

  _toggle(label, hint, checked, onChange) {
    let state = Boolean(checked);
    const sw = h('button', {
      type: 'button',
      className: `st-switch${state ? ' on' : ''}`,
      role: 'switch',
      'aria-checked': String(state),
      onClick: () => {
        state = !state;
        sw.classList.toggle('on', state);
        sw.setAttribute('aria-checked', String(state));
        onChange(state);
      },
    });
    return h('div', { className: 'toggle-row' }, [
      h('div', { className: 'toggle-meta' }, [
        h('span', { className: 'toggle-label', text: label }),
        hint ? h('span', { className: 'toggle-hint', text: hint }) : null,
      ]),
      sw,
    ]);
  }

  _slider(label, value, min, max, unit, onInput) {
    const valEl = h('span', { className: 'slider-val', text: `${value}${unit}` });
    const inp = h('input', {
      type: 'range',
      className: 'slider-input',
      min: String(min),
      max: String(max),
      value: String(value),
      onInput: (e) => {
        const n = Number(e.target.value);
        valEl.textContent = `${n}${unit}`;
        onInput(n);
      },
    });
    return h('div', { className: 'slider-row' }, [
      h('div', { className: 'slider-head' }, [h('span', { text: label }), valEl]),
      inp,
    ]);
  }

  _segmented(options, current, onSelect) {
    return h(
      'div',
      { className: 'seg-group' },
      options.map((opt) =>
        h('button', {
          type: 'button',
          className: `seg-btn${opt.value === current ? ' active' : ''}`,
          text: opt.label,
          onClick: () => onSelect(opt.value),
        }),
      ),
    );
  }

  _renderInspector() {
    const sec = NAV_SECTIONS.find((s) => s.id === this.activeSection) || NAV_SECTIONS[0];
    this.inspectorEl.textContent = '';

    this.inspectorEl.appendChild(
      h('div', { className: 'section-header' }, [
        h('div', { className: 'section-title', text: sec.title }),
        h('div', { className: 'section-desc', text: sec.desc }),
      ]),
    );

    const c = this.config;
    if (sec.id === 'overview') {
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '核心控制' }),
          this._toggle('启用 Liquid Glass', '关闭后恢复 Antigravity 原生输入框', c.enabled, (v) =>
            this._patch({ enabled: v }, { rerenderInspector: true }),
          ),
          this._toggle('光学玻璃材质', '多层半透、柔焦与发丝级高光边棱', c.glassEnabled, (v) =>
            this._patch({ glassEnabled: v }, { rerenderInspector: true }),
          ),
          this._toggle('动态透镜折射', '采样背后内容并激活曲面边缘折射', c.refraction.dynamicRefraction, (v) =>
            this._patch({ refraction: { dynamicRefraction: v } }, { rerenderInspector: true }),
          ),
          this._toggle('智能尺寸自适应', '随行数平滑伸缩，超限转为内部滚动', c.sizing.autoExpand, (v) =>
            this._patch({ sizing: { autoExpand: v } }, { rerenderInspector: true }),
          ),
          this._toggle('左侧边栏同款玻璃', '将同款液态玻璃运用于左侧导航、空闲列表与激活项', c.sidebar?.enabled !== false, (v) =>
            this._patch({ sidebar: { enabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '全局界面液态玻璃覆盖',
            '同步美化对话气泡、代码块、表格、命令面板、弹窗气泡、右侧工作台及插件市场',
            c.globalSurfaces?.conversationStream !== false && c.globalSurfaces?.modalsAndPopovers !== false,
            (v) =>
              this._patch(
                {
                  globalSurfaces: {
                    ambientBackdrop: v,
                    conversationStream: v,
                    modalsAndPopovers: v,
                    workbenchPanes: v,
                    secondaryPages: v,
                    microAnimations: v,
                  },
                },
                { rerenderInspector: true },
              ),
          ),
        ]),
      );

      const quickPresets = h('div', { className: 'preset-grid' });
      for (const p of BUILTIN_PRESETS) {
        quickPresets.appendChild(
          h('div', {
            className: `preset-card${c.activePresetId === p.id ? ' active' : ''}`,
            onClick: () => this._applyPreset(p.id),
          }, [
            h('div', { className: 'preset-thumb', style: `background:${p.accentPreview}` }),
            h('div', { className: 'preset-info' }, [
              h('div', { className: 'preset-name' }, [
                p.name,
                h('span', { className: 'preset-tag', text: p.badge }),
              ]),
              h('div', { className: 'preset-desc', text: p.description }),
            ]),
          ]),
        );
      }
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '内置预设' }),
          quickPresets,
        ]),
      );
    } else if (sec.id === 'material') {
      const m = c.material;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '玻璃材质参数' }),
          this._slider('玻璃浓度 (不透明度)', m.opacity, 0, 100, '%', (v) => this._patch({ material: { opacity: v } })),
          this._slider('背景模糊半径', m.blur, 0, 50, 'px', (v) => this._patch({ material: { blur: v } })),
          this._slider('曲面折射强度', m.refractionStrength, 0, 100, '', (v) => this._patch({ material: { refractionStrength: v } })),
          this._slider('背景色彩饱和度', m.saturation, 0, 200, '%', (v) => this._patch({ material: { saturation: v } })),
          this._slider('玻璃内部亮度', m.innerBrightness, 0, 100, '', (v) => this._patch({ material: { innerBrightness: v } })),
          this._slider('边缘高光强度', m.edgeHighlight, 0, 100, '', (v) => this._patch({ material: { edgeHighlight: v } })),
          this._slider('外框轮廓透明度', m.borderOpacity, 0, 100, '%', (v) => this._patch({ material: { borderOpacity: v } })),
          this._slider('空间悬浮阴影', m.shadowIntensity, 0, 100, '', (v) => this._patch({ material: { shadowIntensity: v } })),
          this._slider('圆角半径', m.borderRadius, 0, 50, 'px', (v) => this._patch({ material: { borderRadius: v } })),
          this._toggle(
            '底层文字自动极透明（不挡字）',
            '输入框为空且下方检测到对话文字时丝滑切换最透明；输入任意文字符号一律保持原样',
            m.smartTextTransparency !== false,
            (v) => this._patch({ material: { smartTextTransparency: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
    } else if (sec.id === 'refraction') {
      const r = c.refraction;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '环境感知与光照开关' }),
          this._toggle('环境背景感知', '实时采样输入框后方的页面色彩与明暗', r.environmentAware, (v) =>
            this._patch({ refraction: { environmentAware: v } }, { rerenderInspector: true }),
          ),
          this._toggle('动态边缘折射', '启用 SVG 曲面透镜位移折射', r.dynamicRefraction, (v) =>
            this._patch({ refraction: { dynamicRefraction: v } }, { rerenderInspector: true }),
          ),
          this._toggle('光标跟随柔光', '鼠标掠过玻璃表面时呈现自然白光反射', r.mouseFollowLight, (v) =>
            this._patch({ refraction: { mouseFollowLight: v } }, { rerenderInspector: true }),
          ),
          this._toggle('边棱微光流动', '玻璃高光沿边缘缓慢呼吸流转', r.edgeFlowHighlight, (v) =>
            this._patch({ refraction: { edgeFlowHighlight: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '折射与光源调节' }),
          this._slider('环境色彩融合度', r.envColorInfluence, 0, 100, '%', (v) => this._patch({ refraction: { envColorInfluence: v } })),
          this._slider('顶部环境漫射光', r.ambientLight, 0, 100, '', (v) => this._patch({ refraction: { ambientLight: v } })),
          this._slider('主高光入射角度', r.highlightAngle, 0, 360, '°', (v) => this._patch({ refraction: { highlightAngle: v } })),
          this._slider('高光衰减位置', r.highlightPosition, 0, 100, '%', (v) => this._patch({ refraction: { highlightPosition: v } })),
          this._slider('边缘透镜曲率宽度', r.edgeRefraction, 0, 100, '', (v) => this._patch({ refraction: { edgeRefraction: v } })),
          this._slider('微光流动速度', r.lightingSpeed, 0, 200, '%', (v) => this._patch({ refraction: { lightingSpeed: v } })),
        ]),
      );
    } else if (sec.id === 'sizing') {
      const s = c.sizing;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '尺寸与间距控制' }),
          this._toggle('自动高度伸缩', '空输入保持精简，多行平滑增高', s.autoExpand, (v) =>
            this._patch({ sizing: { autoExpand: v } }, { rerenderInspector: true }),
          ),
          this._slider('最小高度', s.minHeight, 40, 160, 'px', (v) => this._patch({ sizing: { minHeight: v } })),
          this._slider('最大高度', s.maxHeight, 100, 480, 'px', (v) => this._patch({ sizing: { maxHeight: v } })),
          this._slider('最小宽度', s.minWidth, 240, 720, 'px', (v) => this._patch({ sizing: { minWidth: v } })),
          this._slider('最大宽度', s.maxWidth, 420, 1400, 'px', (v) => this._patch({ sizing: { maxWidth: v } })),
          this._slider('左右内边距', s.paddingX, 8, 40, 'px', (v) => this._patch({ sizing: { paddingX: v } })),
          this._slider('上下内边距', s.paddingY, 6, 32, 'px', (v) => this._patch({ sizing: { paddingY: v } })),
          this._slider('输入文字大小', s.fontSize, 12, 24, 'px', (v) => this._patch({ sizing: { fontSize: v } })),
          this._slider('发送按钮尺寸', s.sendButtonSize, 26, 52, 'px', (v) => this._patch({ sizing: { sendButtonSize: v } })),
          this._slider('底部悬浮间距', s.bottomOffset, 0, 64, 'px', (v) => this._patch({ sizing: { bottomOffset: v } })),
        ]),
      );
    } else if (sec.id === 'sidebar') {
      const sb = c.sidebar || DEFAULT_CONFIG.sidebar;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '左侧边栏液态玻璃' }),
          this._toggle('启用左侧边栏同款玻璃', '将当前输入框光学玻璃体系同步应用到左侧栏', sb.enabled, (v) =>
            this._patch({ sidebar: { enabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle('悬浮圆角内嵌卡片', '呈现 macOS Tahoe 风格的悬浮圆角侧边栏轮廓', sb.floatingInset, (v) =>
            this._patch({ sidebar: { floatingInset: v } }, { rerenderInspector: true }),
          ),
          this._toggle('列表与按钮同款玻璃胶囊', '为新建会话/自动化/插件/空闲对话行与收起按钮应用同款玻璃反馈', sb.rowGlassHighlight, (v) =>
            this._patch({ sidebar: { rowGlassHighlight: v } }, { rerenderInspector: true }),
          ),
          this._toggle('与输入框完全同步材质', '自动沿用输入框的模糊、折射、亮度、阴影与圆角比例', sb.syncWithComposer, (v) =>
            this._patch({ sidebar: { syncWithComposer: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
      if (!sb.syncWithComposer) {
        this.inspectorEl.appendChild(
          h('div', { className: 'ctrl-group' }, [
            h('div', { className: 'ctrl-group-title', text: '侧栏独立微调' }),
            this._slider('侧栏圆角半径', sb.borderRadius, 0, 40, 'px', (v) => this._patch({ sidebar: { borderRadius: v } })),
            this._slider('侧栏玻璃浓度倍率', sb.opacityScale, 40, 160, '%', (v) => this._patch({ sidebar: { opacityScale: v } })),
          ]),
        );
      }
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '任务与菜单栏拖动液态拉伸' }),
          this._toggle('启用拖动液态拉伸与弹性回弹', '拖得越快沿方向越拉长，带有柔性跟随阻尼、动态折射增强与流动边光', sb.dragStretchEnabled !== false, (v) =>
            this._patch({ sidebar: { dragStretchEnabled: v } }, { rerenderInspector: true }),
          ),
          this._slider('液态拉伸与形变强度', sb.dragStretchIntensity ?? 115, 0, 200, '%', (v) =>
            this._patch({ sidebar: { dragStretchIntensity: v } }),
          ),
          this._slider('拖动实时折射增幅', sb.dragRefractionBoost ?? 120, 0, 200, '%', (v) =>
            this._patch({ sidebar: { dragRefractionBoost: v } }),
          ),
        ]),
      );
    } else if (sec.id === 'global-surfaces') {
      const gs = c.globalSurfaces || DEFAULT_CONFIG.globalSurfaces;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '全局 Antigravity 液态玻璃覆盖' }),
          this._toggle(
            '全局氛围底景与透明壳层',
            '无独立壁纸插件时提供静态深/浅色光场层次，检测到 Wallpaper Engine 时自动让位',
            gs.ambientBackdrop !== false,
            (v) => this._patch({ globalSurfaces: { ambientBackdrop: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '对话流、代码块与制品卡片',
            '美化用户气泡、步骤计划、工具/思考折叠、代码块、表格、引用与悬浮回底按钮（0 嵌套模糊，165Hz 丝滑滚动）',
            gs.conversationStream !== false,
            (v) => this._patch({ globalSurfaces: { conversationStream: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '全局弹窗、FastPick 搜索与通知',
            '为 Ctrl+K 命令面板、模型/权限选择器、右键菜单、悬浮提示、Toast 通知与语音浮窗提供毛玻璃与弹簧绽放动效',
            gs.modalsAndPopovers !== false,
            (v) => this._patch({ globalSurfaces: { modalsAndPopovers: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '右侧分屏、总览面板与浏览器/终端栏',
            '覆盖辅助分屏标签、浮动迷你输入框、Swarm 总览卡片、内置浏览器地址栏与终端头部（保持画布零干扰）',
            gs.workbenchPanes !== false,
            (v) => this._patch({ globalSurfaces: { workbenchPanes: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '插件市场、自动化与首页二级界面',
            '为插件卡片、MCP/Sidecar 行、自动化调度页与欢迎页卡片应用统一液态玻璃与悬停微抬',
            gs.secondaryPages !== false,
            (v) => this._patch({ globalSurfaces: { secondaryPages: v } }, { rerenderInspector: true }),
          ),
          this._toggle(
            '全局分段胶囊滑动与弹窗联动',
            '为设置外的分段切换器启用弹簧滑动玻璃胶囊，并在 FastPick/弹窗打开时自动退让底部栏与暂停底层流光',
            gs.microAnimations !== false,
            (v) => this._patch({ globalSurfaces: { microAnimations: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
    } else if (sec.id === 'session-switcher') {
      const sw = c.sessionSwitcher || DEFAULT_CONFIG.sessionSwitcher;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '原生任务栏与菜单栏拖动切换胶囊' }),
          this._toggle('左侧任务栏拖动切换胶囊', '直接在左侧会话列表上拖动液态玻璃胶囊上下滑动、拉伸、融合并松手切换会话', sw.sidebarLensEnabled !== false, (v) =>
            this._patch({ sessionSwitcher: { sidebarLensEnabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle('左上角菜单栏拖动切换胶囊', '在 Antigravity / 工作区 / 视图 / 窗口 胶囊内左右拖动液态玻璃并松手触发菜单', sw.menubarLensEnabled !== false, (v) =>
            this._patch({ sessionSwitcher: { menubarLensEnabled: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '可选独立悬浮会话栏' }),
          this._toggle('额外顶部悬浮会话胶囊栏', '在聊天主区顶部额外显示横向液态玻璃最近会话条', Boolean(sw.topEnabled), (v) =>
            this._patch({ sessionSwitcher: { topEnabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle('额外底部悬浮会话任务栏', '在输入框下方显示收藏与最近会话条（默认拖动切换，支持自适应尺寸）', Boolean(sw.bottomEnabled), (v) =>
            this._patch({ sessionSwitcher: { bottomEnabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle('尺寸与窗口自适应', '随聊天区宽度、侧栏开关与窗口窄屏自动缩放胶囊尺寸与紧凑排布', sw.adaptiveSizing !== false, (v) =>
            this._patch({ sessionSwitcher: { adaptiveSizing: v } }, { rerenderInspector: true }),
          ),
          this._toggle('与输入框同宽对齐', '底部悬浮胶囊栏最大宽度自动与上方聊天输入框保持一致居中对齐', sw.matchComposerWidth !== false, (v) =>
            this._patch({ sessionSwitcher: { matchComposerWidth: v } }, { rerenderInspector: true }),
          ),
          this._toggle('底部胶囊排序编辑模式', '开启后拖动改为重排顺序；关闭时拖动即切换目标会话（也可按住 Alt 随时拖动排序）', Boolean(sw.reorderMode), (v) =>
            this._patch({ sessionSwitcher: { reorderMode: v } }, { rerenderInspector: true }),
          ),
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '胶囊尺寸与玻璃材质' }),
          this._slider('胶囊宽度', sw.capsuleWidth, 88, 240, 'px', (v) => this._patch({ sessionSwitcher: { capsuleWidth: v } })),
          this._slider('胶囊高度', sw.capsuleHeight, 24, 48, 'px', (v) => this._patch({ sessionSwitcher: { capsuleHeight: v } })),
          this._slider('胶囊间距', sw.capsuleGap, 2, 20, 'px', (v) => this._patch({ sessionSwitcher: { capsuleGap: v } })),
          this._slider('胶囊透明度', sw.capsuleOpacity, 5, 90, '%', (v) => this._patch({ sessionSwitcher: { capsuleOpacity: v } })),
          this._slider('背景模糊强度', sw.backdropBlur, 0, 50, 'px', (v) => this._patch({ sessionSwitcher: { backdropBlur: v } })),
          this._slider('实时折射强度', sw.refractionStrength, 0, 100, '', (v) => this._patch({ sessionSwitcher: { refractionStrength: v } })),
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '液态物理与显示数量' }),
          this._slider('拖动拉伸强度', sw.stretchIntensity, 0, 200, '%', (v) => this._patch({ sessionSwitcher: { stretchIntensity: v } })),
          this._slider('惯性滑行强度', sw.inertiaIntensity, 0, 200, '%', (v) => this._patch({ sessionSwitcher: { inertiaIntensity: v } })),
          this._slider('磁吸定位强度', sw.magneticStrength, 0, 200, '%', (v) => this._patch({ sessionSwitcher: { magneticStrength: v } })),
          this._slider('弹性回弹速度', sw.reboundSpeed, 40, 220, '%', (v) => this._patch({ sessionSwitcher: { reboundSpeed: v } })),
          this._slider('整体动画速度', sw.animationSpeed, 40, 220, '%', (v) => this._patch({ sessionSwitcher: { animationSpeed: v } })),
          this._slider('最近会话显示数', sw.maxRecentCount, 2, 16, '项', (v) => this._patch({ sessionSwitcher: { maxRecentCount: v } })),
          this._slider('收藏会话显示数', sw.maxFavoriteCount, 1, 12, '项', (v) => this._patch({ sessionSwitcher: { maxFavoriteCount: v } })),
        ]),
      );
    } else if (sec.id === 'animation') {
      const a = c.animation;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '交互动态反馈' }),
          this._toggle('悬停微抬反馈', '指针移入时轻盈上浮', a.hoverFeedback, (v) =>
            this._patch({ animation: { hoverFeedback: v } }, { demoAnim: 'hover' }),
          ),
          this._toggle('聚焦景深动画', '激活输入时呈现柔和景深抬升', a.focusAnimation, (v) =>
            this._patch({ animation: { focusAnimation: v } }, { demoAnim: 'focus' }),
          ),
          this._toggle('发送回弹动画', '消息发出后阻尼回弹至紧凑高度', a.sendAnimation, (v) =>
            this._patch({ animation: { sendAnimation: v } }, { demoAnim: 'send' }),
          ),
          this._toggle('多行动态圆角', '单行胶囊过渡至多行卡片时平滑微调圆角', a.dynamicRadiusShift, (v) =>
            this._patch({ animation: { dynamicRadiusShift: v } }),
          ),
          this._slider('动画响应速度', a.animationSpeed, 20, 200, '%', (v) =>
            this._patch({ animation: { animationSpeed: v } }, { demoAnim: 'focus' }),
          ),
          this._slider('动画幅度强度', a.animationIntensity, 0, 100, '%', (v) =>
            this._patch({ animation: { animationIntensity: v } }, { demoAnim: 'focus' }),
          ),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:4px;' }, [
            h('button', {
              type: 'button',
              className: 'st-btn',
              text: '演示聚焦抬升',
              onClick: () => this._previewAnimationFeedback('focus'),
            }),
            h('button', {
              type: 'button',
              className: 'st-btn',
              text: '演示发送回弹',
              onClick: () => this._previewAnimationFeedback('send'),
            }),
          ]),
        ]),
      );
      const ctb = c.collapsibleToolbar || DEFAULT_CONFIG.collapsibleToolbar;
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '右上角液态玻璃折叠工具栏（铺轨式展开）' }),
          this._toggle('启用折叠液态玻璃胶囊', '将右上角原生工具栏整合为带铺轨滚动展开动画的可折叠一级玻璃胶囊', ctb.enabled !== false, (v) =>
            this._patch({ collapsibleToolbar: { enabled: v } }, { rerenderInspector: true }),
          ),
          this._toggle('启动时默认展开', '关闭时默认收起为紧凑箭头胶囊；开启时默认展开全部工具按钮', Boolean(ctb.defaultExpanded), (v) =>
            this._patch({ collapsibleToolbar: { defaultExpanded: v } }, { rerenderInspector: true }),
          ),
          this._toggle('记忆上次展开/收起状态', '持久化保存右上角工具栏最后一次状态并在重启后恢复', ctb.rememberState !== false, (v) =>
            this._patch({ collapsibleToolbar: { rememberState: v } }, { rerenderInspector: true }),
          ),
          this._slider('玻璃轨道领先延迟', ctb.runwayDelayMs ?? 300, 0, 600, 'ms', (v) =>
            this._patch({ collapsibleToolbar: { runwayDelayMs: v } }),
          ),
          this._slider('匀速铺轨行程时长', ctb.runwayDurationMs ?? 320, 140, 700, 'ms', (v) =>
            this._patch({ collapsibleToolbar: { runwayDurationMs: v } }),
          ),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:4px;' }, [
            h('button', {
              type: 'button',
              className: 'st-btn',
              text: ctb.expanded ? '立即收起工具栏' : '立即展开工具栏',
              onClick: () =>
                this._patch({ collapsibleToolbar: { expanded: !ctb.expanded } }, { rerenderInspector: true }),
            }),
            h('button', {
              type: 'button',
              className: 'st-btn',
              text: '恢复默认收起',
              onClick: () => {
                this._patch(
                  {
                    collapsibleToolbar: {
                      enabled: true,
                      defaultExpanded: false,
                      rememberState: true,
                      expanded: false,
                      runwayDelayMs: 300,
                      runwayDurationMs: 320,
                    },
                  },
                  { rerenderInspector: true },
                );
                this._toast('已恢复右上角工具栏默认收起设置');
              },
            }),
          ]),
        ]),
      );
    } else if (sec.id === 'theme') {
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '明暗玻璃主题' }),
          this._segmented(
            [
              { value: 'auto', label: '自动感知' },
              { value: 'light', label: '浅色玻璃' },
              { value: 'dark', label: '深色玻璃' },
            ],
            c.themeMode,
            (v) => {
              if (v === 'light' || v === 'dark') {
                this.simEnv = v;
                this.previewStage.setAttribute('data-env', v);
                this._renderSimPills();
              }
              this._patch({ themeMode: v }, { rerenderInspector: true });
            },
          ),
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '独立悬浮控制中心' }),
          this._toggle('在聊天页显示 Glass 胶囊', '右上角低干扰悬浮入口 (快捷键 Ctrl+Alt+G)', c.controlCenter.visible, (v) =>
            this._patch({ controlCenter: { visible: v } }, { rerenderInspector: true }),
          ),
          this._toggle('默认展开面板', '进入对话时直接展开快捷面板', c.controlCenter.expanded, (v) =>
            this._patch({ controlCenter: { expanded: v } }, { rerenderInspector: true }),
          ),
          h('button', {
            type: 'button',
            className: 'st-btn',
            text: '重置悬浮胶囊位置',
            onClick: () => {
              this._patch({ controlCenter: { x: null, y: null, visible: true } });
              this._toast('已重置悬浮胶囊默认位置');
            },
          }),
        ]),
      );
    } else if (sec.id === 'presets') {
      const allPresets = getAllPresets(c);
      const list = h('div', { className: 'preset-grid' });
      for (const p of allPresets) {
        const actions = [];
        if (!p.builtin) {
          actions.push(
            h('button', {
              type: 'button',
              className: 'st-btn',
              style: 'height:24px;padding:0 8px;font-size:11px;',
              text: '改名',
              onClick: async (e) => {
                e.stopPropagation();
                const nextName = window.prompt('输入新预设名称：', p.name);
                if (!nextName || !nextName.trim()) return;
                try {
                  const res = await apiFetch(`/api/presets/custom/${encodeURIComponent(p.id)}`, {
                    method: 'PATCH',
                    body: { name: nextName.trim() },
                  });
                  this.config = sanitizeConfig(res.config);
                  this._syncUiAll();
                  this._toast('预设已重命名');
                } catch (err) {
                  this._toast(err.message);
                }
              },
            }),
          );
          actions.push(
            h('button', {
              type: 'button',
              className: 'st-btn danger',
              style: 'height:24px;padding:0 8px;font-size:11px;',
              text: '删除',
              onClick: async (e) => {
                e.stopPropagation();
                try {
                  const res = await apiFetch(`/api/presets/custom/${encodeURIComponent(p.id)}`, {
                    method: 'DELETE',
                  });
                  this.config = sanitizeConfig(res.config);
                  this._syncUiAll();
                  this._toast('自定义预设已删除');
                } catch (err) {
                  this._toast(err.message);
                }
              },
            }),
          );
        }
        list.appendChild(
          h('div', {
            className: `preset-card${c.activePresetId === p.id ? ' active' : ''}`,
            onClick: () => this._applyPreset(p.id),
          }, [
            h('div', {
              className: 'preset-thumb',
              style: `background:${p.accentPreview || 'linear-gradient(145deg, rgba(255,255,255,0.35), rgba(140,144,156,0.22))'}`,
            }),
            h('div', { className: 'preset-info' }, [
              h('div', { className: 'preset-name' }, [
                p.name,
                h('span', { className: 'preset-tag', text: p.builtin ? p.badge || '内置' : '自定义' }),
              ]),
              h('div', { className: 'preset-desc', text: p.description || '自定义液态玻璃预设' }),
            ]),
            actions.length ? h('div', { className: 'preset-actions' }, actions) : null,
          ]),
        );
      }

      const nameInput = h('input', {
        type: 'text',
        className: 'st-input',
        placeholder: '输入自定义预设名称…',
      });
      const savePresetBtn = h('button', {
        type: 'button',
        className: 'st-btn primary',
        text: '保存当前参数为新预设',
        onClick: async () => {
          const name = nameInput.value.trim();
          if (!name) return this._toast('请输入预设名称');
          try {
            const res = await apiFetch('/api/presets/custom', { method: 'POST', body: { name } });
            this.config = sanitizeConfig(res.config);
            nameInput.value = '';
            this._syncUiAll();
            this._toast(`已保存预设：${name}`);
          } catch (err) {
            this._toast(err.message);
          }
        },
      });

      const fileInput = h('input', {
        type: 'file',
        accept: 'application/json,.json',
        style: 'display:none',
        onChange: async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const parsed = JSON.parse(await file.text());
            const res = await apiFetch('/api/import', { method: 'POST', body: parsed });
            this.config = sanitizeConfig(res.config);
            this._syncUiAll();
            this._toast('已导入配置与预设');
          } catch (err) {
            this._toast(`导入失败：${err.message}`);
          }
          fileInput.value = '';
        },
      });

      const exportBtn = h('button', {
        type: 'button',
        className: 'st-btn',
        text: '导出配置 JSON',
        onClick: async () => {
          try {
            const bundle = await apiFetch('/api/export');
            const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `liquid-glass-config-${Date.now()}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            this._toast('已导出配置文件');
          } catch (err) {
            this._toast(err.message);
          }
        },
      });

      const importBtn = h('button', {
        type: 'button',
        className: 'st-btn',
        text: '导入配置 JSON',
        onClick: () => fileInput.click(),
      });

      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '预设列表' }),
          list,
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '新建自定义预设' }),
          nameInput,
          savePresetBtn,
        ]),
      );
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '配置备份与迁移' }),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' }, [exportBtn, importBtn]),
          fileInput,
        ]),
      );
    } else if (sec.id === 'advanced') {
      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '渲染性能模式' }),
          this._segmented(
            [
              { value: 'quality', label: '高质量' },
              { value: 'balanced', label: '平衡' },
              { value: 'performance', label: '轻量省电' },
            ],
            c.performanceMode,
            (v) => this._patch({ performanceMode: v }, { rerenderInspector: true }),
          ),
          this._toggle('低功耗设备自动降级', '低核数或低内存环境自动采用平衡档', c.autoDegradeLowEnd, (v) =>
            this._patch({ autoDegradeLowEnd: v }, { rerenderInspector: true }),
          ),
          h('div', { className: 'ctrl-group-title', style: 'margin-top:4px;', text: '动态效果减弱' }),
          this._segmented(
            [
              { value: 'auto', label: '跟随系统' },
              { value: 'on', label: '减弱动效' },
              { value: 'off', label: '标准动效' },
            ],
            c.reducedMotion,
            (v) => this._patch({ reducedMotion: v }, { rerenderInspector: true }),
          ),
        ]),
      );

      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: 'Antigravity 宿主实时同步' }),
          h('div', {
            className: 'toggle-hint',
            text: `调试端口 127.0.0.1:${c.debugPort} · 已连接窗口：${this.status.cdp?.attachedTargets || 0}（启动后自动同步）`,
          }),
          h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:8px;' }, [
            h('button', { type: 'button', className: 'st-btn primary', text: '立即重新挂载', onClick: () => this._attachHost(true) }),
            h('button', { type: 'button', className: 'st-btn', text: '卸载还原原生', onClick: () => this._detachHost() }),
          ]),
          h('div', {
            className: 'toggle-hint',
            text: '快捷键：Ctrl+Alt+G 打开/收起悬浮面板 · Ctrl+Alt+Shift+L 一键还原原生界面。',
          }),
        ]),
      );

      this.inspectorEl.appendChild(
        h('div', { className: 'ctrl-group' }, [
          h('div', { className: 'ctrl-group-title', text: '出厂重置' }),
          h('button', {
            type: 'button',
            className: 'st-btn danger',
            text: '恢复默认参数（保留自定义预设）',
            onClick: () => this._resetDefaults(),
          }),
        ]),
      );
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__lgcStudioApp = new LiquidGlassStudioApp();
});
