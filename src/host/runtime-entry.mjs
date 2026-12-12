// Antigravity Host Runtime Entrypoint (bundled into dist/host-runtime.js & Userscript).
// Supports bidirectional sync over both HTTP/SSE (on loopback HTTP workbench) and
// pendingHostPatch queue (for HTTPS Antigravity host where Mixed Content blocks HTTP fetch).

import { DEFAULT_CONFIG, DOM_IDS, PLUGIN_VERSION, mergeConfigPatch, sanitizeConfig } from '../shared/schema.mjs';
import { applyPresetToConfig } from '../shared/presets.mjs';
import { ComposerAdapter } from './composer-adapter.mjs';
import { FloatingControlCenter } from '../ui/floating-control-center.mjs';
import { SessionSwitcherController } from '../ui/session-switcher.mjs';
import { CollapsibleToolbarController } from '../ui/collapsible-toolbar.mjs';
import { GlobalGlassEnhancer } from '../ui/global-glass-enhancer.mjs';
import { installHostSettingsNavAlignMemoizer } from '../ui/settings-glass.mjs';
import { buildSessionLists } from '../core/session-manager.mjs';

const STORAGE_KEY = 'agy_liquid_glass_input_config_v1';

export function bootLiquidGlassRuntime(options = {}) {
  const win = options.win || window;
  const doc = options.doc || document;

  const existing = win[DOM_IDS.globalKey];
  if (existing && typeof existing.destroy === 'function') {
    if (options.reuseIfSameVersion && existing.version === PLUGIN_VERSION) {
      if (options.initialConfig) existing.applyExternalConfig(options.initialConfig);
      return existing;
    }
    existing.destroy();
  }

  const sidecarOrigin = String(options.sidecarOrigin || '').replace(/\/+$/, '');
  const sidecarToken = String(options.sidecarToken || '');
  const isHttpsHost = win.location?.protocol === 'https:';
  const canDirectHttp = Boolean(sidecarOrigin) && (!isHttpsHost || sidecarOrigin.startsWith('https:'));

  let config = loadInitialConfig(win, options.initialConfig);
  let pendingHostConfig = null;
  let sse = null;
  let syncTimer = 0;
  let saveLocalTimer = 0;
  let destroyed = false;
  let configRevision = 0;

  let sessionSwitcher = null;
  let settingsModalOpen = false;
  let otherModalOpen = false;
  const restoreNavAlignMemoizer = installHostSettingsNavAlignMemoizer(win);

  function syncAnyModalOpenState() {
    const anyOpen = Boolean(settingsModalOpen || otherModalOpen);
    if (doc?.documentElement) {
      if (anyOpen) doc.documentElement.setAttribute('data-agy-lgc-modal-open', '1');
      else doc.documentElement.removeAttribute('data-agy-lgc-modal-open');
    }
    sessionSwitcher?.setBottomRetracted(anyOpen, { reducedMotion: adapter.isReducedMotion() });
  }

  function isOpticalOnlyPatch(patch) {
    if (!patch || typeof patch !== 'object') return false;
    const keys = Object.keys(patch);
    if (keys.length === 0) return false;
    const allowed = new Set(['material', 'refraction', 'animation', 'themeMode', 'performanceMode', 'reducedMotion', 'glassEnabled', 'activePresetId']);
    return keys.every((k) => allowed.has(k));
  }

  const adapter = new ComposerAdapter({
    win,
    doc,
    onTelemetry: (tel) => {
      controlCenter.update(config, tel.theme);
      syncSessionSwitcher(tel);
      syncCollapsibleToolbar();
    },
    onSettingsOpenChange: (isOpen) => {
      settingsModalOpen = Boolean(isOpen);
      syncAnyModalOpenState();
    },
    onLayoutChange: () => {
      sessionSwitcher?.reposition();
    },
  });

  const globalEnhancer = new GlobalGlassEnhancer({
    win,
    doc,
    isReducedMotion: () => adapter.isReducedMotion(),
    onModalStateChange: (isOpen) => {
      otherModalOpen = Boolean(isOpen);
      syncAnyModalOpenState();
    },
  });

  const collapsibleToolbar = new CollapsibleToolbarController({
    config,
    onConfigPatch: (patch) => api.updateConfig(patch),
    isReducedMotion: () => adapter.isReducedMotion(),
  });

  let lastToolbarConfigRef = null;
  function syncCollapsibleToolbar() {
    if (config !== lastToolbarConfigRef) {
      lastToolbarConfigRef = config;
      collapsibleToolbar.updateConfig(config);
    }
    if (config.enabled && config.collapsibleToolbar?.enabled !== false) {
      const tb = doc.querySelector('[data-testid="pane-titlebar-toolbar"]');
      if (tb && (tb !== collapsibleToolbar.toolbar || !collapsibleToolbar.runwayEl?.isConnected)) {
        collapsibleToolbar.attach(tb);
      }
    }
  }

  sessionSwitcher = new SessionSwitcherController({
    win,
    doc,
    onSwitch: (id) => adapter.switchToSession(id),
    onToggleFavorite: (id) => {
      const curFavs = Array.isArray(config.sessionSwitcher?.favoriteIds) ? config.sessionSwitcher.favoriteIds : [];
      const nextFavs = curFavs.includes(id) ? curFavs.filter((f) => f !== id) : [id, ...curFavs];
      api.updateConfig({ sessionSwitcher: { favoriteIds: nextFavs } });
    },
    onReorder: (orderIds) => {
      api.updateConfig({ sessionSwitcher: { customOrder: orderIds } });
    },
    onToggleReorderMode: () => {
      api.updateConfig({ sessionSwitcher: { reorderMode: !config.sessionSwitcher?.reorderMode } });
    },
  });

  function syncSessionSwitcher(tel = adapter.getTelemetry()) {
    const rawSessions = Array.isArray(tel?.sessions) ? tel.sessions : adapter.getSessionsSnapshot();
    const lists = buildSessionLists(rawSessions, config.sessionSwitcher || {});
    sessionSwitcher.update(config, tel?.theme || 'dark', lists);
  }

  const controlCenter = new FloatingControlCenter({
    win,
    doc,
    onPatch: (patch, opts) => api.updateConfig(patch, opts),
    onPreset: (presetId) => api.applyPreset(presetId),
    onReset: () => api.resetDefaults(),
    onOpenStudio: () => api.openStudio(),
  });

  function saveLocal(cfg, immediate = false) {
    const commit = () => {
      saveLocalTimer = 0;
      try {
        win.localStorage?.setItem(STORAGE_KEY, JSON.stringify(cfg));
      } catch {
        /* ignore */
      }
    };
    if (saveLocalTimer) {
      win.clearTimeout(saveLocalTimer);
      saveLocalTimer = 0;
    }
    if (immediate) {
      commit();
    } else {
      saveLocalTimer = win.setTimeout(commit, 140);
    }
  }

  function pushToSidecar(cfg) {
    pendingHostConfig = sanitizeConfig(cfg);
    if (!canDirectHttp || typeof win.fetch !== 'function') return;
    if (syncTimer) win.clearTimeout(syncTimer);
    syncTimer = win.setTimeout(() => {
      syncTimer = 0;
      const headers = { 'Content-Type': 'application/json' };
      if (sidecarToken) headers['X-Sidecar-Token'] = sidecarToken;
      win
        .fetch(`${sidecarOrigin}/api/config`, {
          method: 'POST',
          headers,
          body: JSON.stringify(cfg),
        })
        .then((r) => {
          if (r.ok) pendingHostConfig = null;
        })
        .catch(() => {});
    }, 60);
  }

  function connectSidecarEvents() {
    if (!canDirectHttp) return;
    const bootRev = configRevision;
    // Fetch fresh authoritative config from Sidecar immediately on boot (overrides stale localStorage unless mutated locally)
    if (typeof win.fetch === 'function') {
      win
        .fetch(`${sidecarOrigin}/api/config`)
        .then((r) => r.json())
        .then((res) => {
          if (!destroyed && configRevision === bootRev && res?.config) api.applyExternalConfig(res.config);
        })
        .catch(() => {});
    }
    if (typeof win.EventSource !== 'function') return;
    try {
      const url = sidecarToken
        ? `${sidecarOrigin}/api/events?token=${encodeURIComponent(sidecarToken)}`
        : `${sidecarOrigin}/api/events`;
      let initialSseHandled = false;
      sse = new win.EventSource(url);
      sse.addEventListener('config', (evt) => {
        if (destroyed) return;
        const isGreeting = !initialSseHandled;
        initialSseHandled = true;
        if (isGreeting && configRevision !== bootRev) return;
        try {
          const parsed = JSON.parse(evt.data);
          if (parsed && typeof parsed === 'object') {
            api.applyExternalConfig(parsed);
          }
        } catch {
          /* ignore */
        }
      });
    } catch {
      /* ignore */
    }
  }

  function onKeyDown(e) {
    if (e.ctrlKey && e.altKey && !e.shiftKey && String(e.key).toLowerCase() === 'g') {
      e.preventDefault();
      const cc = config.controlCenter || {};
      if (!cc.visible) {
        api.updateConfig({ controlCenter: { visible: true, expanded: true } });
      } else {
        api.updateConfig({ controlCenter: { expanded: !cc.expanded } });
      }
      return;
    }
    if (e.ctrlKey && e.altKey && e.shiftKey && String(e.key).toLowerCase() === 'l') {
      e.preventDefault();
      api.setEnabled(false);
    }
  }

  const api = {
    version: PLUGIN_VERSION,
    sidecarOrigin,

    getConfig() {
      return sanitizeConfig(config);
    },

    consumePendingHostPatch() {
      const out = pendingHostConfig;
      pendingHostConfig = null;
      return out;
    },

    applyExternalConfig(nextCfg) {
      configRevision++;
      config = sanitizeConfig(nextCfg, config);
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      return config;
    },

    updateConfig(patch, opts = {}) {
      configRevision++;
      const prevEnabled = Boolean(config.enabled);
      config = mergeConfigPatch(config, patch);
      const fastOptical = prevEnabled && config.enabled && isOpticalOnlyPatch(patch);
      saveLocal(config, !fastOptical);
      if (fastOptical) {
        // Fast path for live glass sliders & presets: skips full DOM rescan, GPU env readback & session scrape!
        adapter.applyOpticalConfigFast(config, { liveScrub: Boolean(opts?.liveScrub) });
        controlCenter.update(config, adapter.getTelemetry().theme);
      } else {
        adapter.applyConfig(config);
        globalEnhancer.sync(config);
        controlCenter.update(config, adapter.getTelemetry().theme);
        syncSessionSwitcher();
        syncCollapsibleToolbar();
      }
      pushToSidecar(config);
      return config;
    },

    applyPreset(presetId) {
      const next = applyPresetToConfig(config, presetId);
      if (!next) return config;
      configRevision++;
      config = next;
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      pushToSidecar(config);
      return config;
    },

    resetDefaults() {
      configRevision++;
      config = sanitizeConfig({ ...DEFAULT_CONFIG, customPresets: config.customPresets || [] });
      saveLocal(config);
      adapter.applyConfig(config);
      globalEnhancer.sync(config);
      controlCenter.update(config, adapter.getTelemetry().theme);
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      pushToSidecar(config);
      return config;
    },

    setEnabled(enabled) {
      return this.updateConfig({ enabled: Boolean(enabled) });
    },

    openStudio() {
      if (sidecarOrigin) {
        const url = sidecarToken
          ? `${sidecarOrigin}/?token=${encodeURIComponent(sidecarToken)}`
          : `${sidecarOrigin}/`;
        win.open(url, '_blank', 'noopener');
      } else if (typeof options.onOpenStudio === 'function') {
        options.onOpenStudio();
      }
    },

    rescan() {
      adapter.scanAndAttach();
      syncSessionSwitcher();
      syncCollapsibleToolbar();
      return adapter.getTelemetry();
    },

    toggleToolbar() {
      collapsibleToolbar.toggle();
      return collapsibleToolbar.getState();
    },

    setToolbarExpanded(expanded, opts = {}) {
      collapsibleToolbar.setExpanded(Boolean(expanded), opts);
      return collapsibleToolbar.getState();
    },

    resetToolbarDefault() {
      api.updateConfig({
        collapsibleToolbar: {
          enabled: true,
          defaultExpanded: false,
          rememberState: true,
          expanded: false,
          runwayDelayMs: 300,
          runwayDurationMs: 320,
        },
      });
      return collapsibleToolbar.getState();
    },

    getToolbarState() {
      return collapsibleToolbar.getState();
    },

    getSettingsState() {
      return adapter.getSettingsState();
    },

    getBottomBarRunwayState() {
      return sessionSwitcher.getBottomRunwayState();
    },

    switchSession(id) {
      return adapter.switchToSession(id);
    },

    getSessions() {
      return adapter.getSessionsSnapshot();
    },

    getTelemetry() {
      return adapter.getTelemetry();
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      win.removeEventListener('keydown', onKeyDown, true);
      if (syncTimer) win.clearTimeout(syncTimer);
      if (saveLocalTimer) {
        win.clearTimeout(saveLocalTimer);
        saveLocalTimer = 0;
        try {
          win.localStorage?.setItem(STORAGE_KEY, JSON.stringify(config));
        } catch {
          /* ignore */
        }
      }
      if (sse) {
        try {
          sse.close();
        } catch {
          /* ignore */
        }
        sse = null;
      }
      collapsibleToolbar.destroy();
      globalEnhancer.destroy();
      sessionSwitcher.destroy();
      adapter.destroy();
      controlCenter.destroy();
      restoreNavAlignMemoizer();
      if (win[DOM_IDS.globalKey] === api) {
        delete win[DOM_IDS.globalKey];
      }
    },
  };

  adapter.start(config);
  globalEnhancer.sync(config);
  controlCenter.mount(config, adapter.getTelemetry().theme);
  syncSessionSwitcher();
  if (adapter.getSettingsState().open || globalEnhancer.isAnyModalOpen()) {
    settingsModalOpen = Boolean(adapter.getSettingsState().open);
    otherModalOpen = Boolean(globalEnhancer.isAnyModalOpen());
    sessionSwitcher.setBottomRetracted(true, { immediate: true });
  }
  syncCollapsibleToolbar();
  win.addEventListener('keydown', onKeyDown, true);
  connectSidecarEvents();

  win[DOM_IDS.globalKey] = api;
  return api;
}

function loadInitialConfig(win, initial) {
  if (initial && typeof initial === 'object') {
    return sanitizeConfig(initial);
  }
  try {
    const raw = win.localStorage?.getItem(STORAGE_KEY);
    if (raw) return sanitizeConfig(JSON.parse(raw));
  } catch {
    /* ignore */
  }
  return sanitizeConfig(DEFAULT_CONFIG);
}
