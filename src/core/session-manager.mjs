// Antigravity Native Conversation Discovery & Real Session Switching Bridge.
// Discovers real Antigravity sessions from [data-testid="conversation-row-sidebar"] + section headers
// and performs real switches by invoking Antigravity's native router link / conversation row click.
// Never mutates or spoofs conversation content or active states manually.

const SHORTCUT_RE = /^Ctrl\+\d+$/i;
const TIME_RE = /^(\d+\s*[mhdw]|刚刚|just now)$/i;
const BLOCK_TEXT_TAGS = new Set(['DIV', 'P', 'LI', 'BR', 'SECTION', 'HEADER', 'SPAN', 'A', 'TIME']);

/**
 * Zero-reflow line-aware text extractor (never reads `el.innerText`, which triggers forced synchronous layout!).
 */
function extractZeroReflowText(el) {
  if (!el) return '';
  const childNodes = el.childNodes;
  if (!childNodes || childNodes.length === 0) {
    return String(el.textContent || '');
  }
  const parts = [];
  const walk = (node) => {
    if (!node) return;
    if (node.nodeType === 3) {
      const t = String(node.nodeValue || '').trim();
      if (t) parts.push(t);
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'SVG' || tag === 'STYLE' || tag === 'SCRIPT') return;
    if (node.getAttribute?.('aria-hidden') === 'true') return;
    if (node.hasAttribute?.('hidden')) return;
    const kids = node.childNodes;
    if (!kids || kids.length === 0) {
      const t = String(node.textContent || '').trim();
      if (t) parts.push(t);
      return;
    }
    const beforeLen = parts.length;
    for (let i = 0; i < kids.length; i++) {
      walk(kids[i]);
    }
    if (parts.length > beforeLen && BLOCK_TEXT_TAGS.has(tag)) {
      parts.push('\n');
    }
  };
  walk(el);
  return parts.join('\n');
}

/**
 * Extract clean title and time label from an Antigravity or Workbench conversation row.
 */
export function parseConversationRowText(rawText = '') {
  const lines = String(rawText || '')
    .split(/\r?\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let title = '';
  let timeLabel = '';
  for (const line of lines) {
    if (SHORTCUT_RE.test(line)) continue;
    if (TIME_RE.test(line)) {
      timeLabel = line;
      continue;
    }
    if (!title) {
      title = line;
    }
  }
  return {
    title: title || lines[0] || '未命名会话',
    timeLabel,
  };
}

/**
 * Pure list builder for Top (Recent + Active) and Bottom (Favorites + Recent with custom order) bars.
 */
export function buildSessionLists(
  sessions = [],
  {
    favoriteIds = [],
    customOrder = [],
    maxRecentCount = 7,
    maxFavoriteCount = 5,
  } = {},
) {
  const favSet = new Set(Array.isArray(favoriteIds) ? favoriteIds : []);
  const orderMap = new Map();
  if (Array.isArray(customOrder)) {
    customOrder.forEach((id, idx) => orderMap.set(id, idx));
  }

  const normalized = [];
  const seen = new Set();
  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i];
    if (!s || !s.id || seen.has(s.id)) continue;
    seen.add(s.id);
    const isFavorite = Boolean(s.isNativePinned || favSet.has(s.id));
    normalized.push({
      ...s,
      isFavorite,
      nativeIndex: i,
    });
  }

  const activeSession = normalized.find((s) => s.isSelected) || normalized[0] || null;

  // Top bar: Recent conversations (preserving recent/running priority, always including activeSession)
  const maxRecent = Math.max(2, Number(maxRecentCount) || 7);
  let recent = normalized.slice(0, maxRecent);
  if (activeSession && !recent.some((s) => s.id === activeSession.id)) {
    recent = [...recent.slice(0, maxRecent - 1), activeSession];
  }

  // Bottom bar: Favorites + Recent, honoring customOrder if configured
  const maxFav = Math.max(1, Number(maxFavoriteCount) || 5);
  const favorites = normalized
    .filter((s) => s.isFavorite)
    .sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    })
    .slice(0, maxFav);

  const favIdsUsed = new Set(favorites.map((f) => f.id));
  const recentForBottom = normalized
    .filter((s) => !favIdsUsed.has(s.id))
    .sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    });

  // Combine favorites first, then recent up to maxRecent + favorites, keeping active session present
  const bottomLimit = maxRecent + favorites.length;
  let bottom = [...favorites, ...recentForBottom].slice(0, Math.max(maxRecent, bottomLimit));
  if (orderMap.size > 0) {
    bottom.sort((a, b) => {
      const oa = orderMap.has(a.id) ? orderMap.get(a.id) : 10000 + a.nativeIndex;
      const ob = orderMap.has(b.id) ? orderMap.get(b.id) : 10000 + b.nativeIndex;
      return oa - ob;
    });
  }
  if (activeSession && !bottom.some((s) => s.id === activeSession.id)) {
    bottom = [...bottom.slice(0, Math.max(1, bottom.length - 1)), activeSession];
  }

  return {
    all: normalized,
    recent,
    favorites,
    bottom,
    activeSession,
  };
}

/**
 * Smart Adaptive Sizing Engine for the Floating Session Switcher Capsules (mirrors Composer AdaptiveSizingController).
 * Aligns bar width with composer effective maxWidth, smoothly compresses per-capsule width on medium screens,
 * and enters compact mode (reduced height/gap/font, hidden time badges) on narrow viewports.
 */
export function computeSwitcherAdaptiveLayout({
  containerWidth = 960,
  viewportWidth = 1280,
  composerWidth = 0,
  itemCount = 4,
  hasModeButton = false,
  swConfig = {},
} = {}) {
  const adaptive = swConfig.adaptiveSizing !== false;
  const matchComposer = swConfig.matchComposerWidth !== false;
  const baseW = Math.max(88, Math.min(240, Number(swConfig.capsuleWidth) || 148));
  const baseH = Math.max(24, Math.min(48, Number(swConfig.capsuleHeight) || 32));
  const baseGap = Math.max(2, Math.min(20, Number(swConfig.capsuleGap) || 8));

  const gutter = viewportWidth <= 640 ? 16 : viewportWidth <= 900 ? 24 : 32;
  const safeAvail = Math.max(220, Math.min(containerWidth || viewportWidth, viewportWidth) - gutter);

  let barMaxWidth = safeAvail;
  if (adaptive && matchComposer && composerWidth >= 120) {
    barMaxWidth = Math.max(Math.min(160, safeAvail), Math.min(Math.round(composerWidth), safeAvail));
  }

  const compact = adaptive && (barMaxWidth < 560 || viewportWidth < 720);
  const ultraCompact = adaptive && barMaxWidth < 340;
  const capsuleHeight = ultraCompact
    ? Math.max(24, Math.round(baseH * 0.80))
    : compact
      ? Math.max(24, Math.round(baseH * 0.86))
      : baseH;
  const capsuleGap = ultraCompact
    ? Math.max(3, Math.round(baseGap * 0.5))
    : compact
      ? Math.max(4, Math.round(baseGap * 0.65))
      : baseGap;
  const fontSize = ultraCompact ? 10.5 : compact ? 11 : 12;
  const hideTimeBadges = adaptive && (compact || barMaxWidth < 720);
  const hideModeLabel = compact;

  const count = Math.max(1, Number(itemCount) || 1);
  const modeChrome = hasModeButton ? (hideModeLabel ? 32 : 68) : 0;
  const trayPad = ultraCompact ? 10 : 14;
  const innerBudget = Math.max(84, barMaxWidth - trayPad - modeChrome - Math.max(0, count - 1) * capsuleGap);

  let capsuleWidth = baseW;
  let isOverflowing = false;
  if (adaptive) {
    const minReadableW = ultraCompact ? 64 : compact ? 78 : 94;
    if (count * baseW > innerBudget) {
      const fitted = Math.floor(innerBudget / count);
      if (fitted >= minReadableW) {
        capsuleWidth = fitted;
      } else {
        capsuleWidth = Math.min(minReadableW, Math.max(58, innerBudget));
        isOverflowing = true;
      }
    }
  } else {
    isOverflowing = count * baseW > innerBudget;
  }

  const reserveHeight = capsuleHeight + (compact ? 14 : 18);

  return {
    barMaxWidth: Math.round(barMaxWidth),
    capsuleWidth: Math.round(capsuleWidth),
    capsuleHeight,
    capsuleGap,
    fontSize,
    compact,
    hideTimeBadges,
    hideModeLabel,
    reserveHeight,
    isOverflowing,
  };
}

function classifyGroup(headerText = '', isRunning = false, isNativePinned = false) {
  const t = String(headerText || '').trim();
  if (isRunning || /运行|running/i.test(t)) return { group: 'running', groupLabel: '正在运行' };
  if (isNativePinned || /置顶|pin|star|收藏/i.test(t)) return { group: 'pinned', groupLabel: '置顶会话' };
  if (/空闲|idle/i.test(t)) return { group: 'idle', groupLabel: '空闲会话' };
  if (/历史|history|archived|旧/i.test(t)) return { group: 'history', groupLabel: '历史会话' };
  return { group: 'recent', groupLabel: t || '最近会话' };
}

export class SessionBridge {
  constructor({ win = window, doc = document } = {}) {
    this.win = win;
    this.doc = doc;
    this._rowMap = new Map();
    this._cachedList = [];
  }

  /**
   * Read the real conversation list directly from Antigravity's sidebar DOM (or Workbench).
   */
  scanSessions() {
    const listRoot =
      this.doc.querySelector('[data-testid="conversation-list-sidebar"]') ||
      this.doc.querySelector('.sidebar-list') ||
      this.doc;

    const nodes = Array.from(
      listRoot.querySelectorAll(
        '[data-testid="section-header"], [data-testid="conversation-row-sidebar"], [data-conv-id]',
      ),
    );

    const sessions = [];
    const seen = new Set();
    let currentHeader = '';
    const pathnameMatch = String(this.win.location?.pathname || '').match(/\/c\/([^/?#]+)/);
    const urlActiveId = pathnameMatch ? pathnameMatch[1] : null;

    this._rowMap.clear();

    for (const el of nodes) {
      if (el.getAttribute('data-testid') === 'section-header') {
        currentHeader = extractZeroReflowText(el).trim().split(/\r?\n/)[0] || '';
        continue;
      }

      const id =
        el.getAttribute('data-cascade-id') ||
        el.getAttribute('data-conv-id') ||
        el.closest?.('a[href*="/c/"]')?.getAttribute('href')?.match(/\/c\/([^/?#]+)/)?.[1] ||
        null;

      if (!id || seen.has(id)) continue;
      seen.add(id);

      const isSelected = el.getAttribute('data-selected') === 'true' || el.classList.contains('active') || id === urlActiveId;
      const isRunning = el.getAttribute('data-ag-cs-row-running') === '1';
      const isNativePinned = el.getAttribute('data-pinned') === 'true';
      const { group, groupLabel } = classifyGroup(currentHeader, isRunning, isNativePinned);
      const { title, timeLabel } = parseConversationRowText(extractZeroReflowText(el));
      const linkEl = el.querySelector?.('a[href]') || el.closest?.('a[href]') || null;
      const href = linkEl?.getAttribute?.('href') || (id.includes('-') ? `/c/${id}` : null);

      let snippet = el.getAttribute('data-subtext') || '';
      if (!snippet && isSelected) {
        const lastMsg = this.doc.querySelector('[data-testid="autoscroll-viewport"] .msg:last-of-type, .prose:last-of-type');
        const msgText = (lastMsg?.textContent || '').trim().replace(/\s+/g, ' ');
        if (msgText) snippet = msgText.slice(0, 60);
      }

      this._rowMap.set(id, { rowEl: el, linkEl, href });
      sessions.push({
        id,
        title,
        timeLabel,
        group,
        groupLabel,
        isSelected,
        isRunning,
        isNativePinned,
        href,
        snippet,
      });
    }

    if (sessions.length > 0) {
      this._cachedList = sessions;
    } else if (this._cachedList.length > 0 && urlActiveId) {
      // Preserve last discovered list if user temporarily collapsed the left sidebar
      this._cachedList = this._cachedList.map((s) => ({
        ...s,
        isSelected: s.id === urlActiveId,
      }));
      return this._cachedList;
    }

    return sessions;
  }

  /**
   * Perform a genuine Antigravity conversation switch without mutating/spoofing DOM state.
   */
  switchToSession(id) {
    if (!id) return { ok: false, reason: 'missing-id' };
    const entry = this._rowMap.get(id);

    // 1. Primary path: live Antigravity / Workbench row DOM click (triggers native router & IPC)
    if (entry?.rowEl && entry.rowEl.isConnected) {
      const target =
        entry.linkEl && entry.linkEl.isConnected
          ? entry.linkEl
          : entry.rowEl.querySelector?.('a[href], span, div') || entry.rowEl;

      // Never trigger trailing archive/kebab action buttons
      if (target && !target.closest?.('button[data-testid]')) {
        try {
          if (typeof target.click === 'function') {
            target.click();
          } else {
            target.dispatchEvent(new this.win.MouseEvent('click', { bubbles: true, cancelable: true }));
          }
          return { ok: true, method: 'native-row-click', id };
        } catch {
          /* continue to fallback */
        }
      }
    }

    // 2. Secondary path when left sidebar was collapsed: SPA route navigation (/c/<id>)
    const cached = this._cachedList.find((s) => s.id === id);
    const href = entry?.href || cached?.href;
    if (href && String(this.win.location?.pathname || '').startsWith('/c/')) {
      const nextUrl = `${href}${this.win.location.search || ''}`;
      try {
        this.win.history.pushState({}, '', nextUrl);
        this.win.dispatchEvent(new this.win.PopStateEvent('popstate'));
        return { ok: true, method: 'spa-popstate', id };
      } catch {
        /* ignore */
      }
    }

    return { ok: false, reason: 'native-row-unavailable', id };
  }
}
