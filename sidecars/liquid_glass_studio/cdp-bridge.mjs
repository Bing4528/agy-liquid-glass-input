// Zero-Enable Ephemeral CDP Bridge & Passive Auto-Attach Daemon for agy-liquid-glass-input.
// Strictly non-invasive: never modifies app.asar, never calls Page.enable/Runtime.enable,
// never edits ~/.gemini/config/config.json, bypasses HTTP_PROXY on 127.0.0.1.

import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_DEBUG_PORT, DOM_IDS, PLUGIN_VERSION } from '../../src/shared/schema.mjs';

// Ensure loopback CDP sockets never route through system HTTP_PROXY / Clash (e.g. 127.0.0.1:7890)
for (const key of ['NO_PROXY', 'no_proxy']) {
  const cur = String(process.env[key] || '').trim();
  const needed = ['127.0.0.1', 'localhost', '::1', '[::1]'];
  const parts = cur ? cur.split(',').map((s) => s.trim()).filter(Boolean) : [];
  for (const host of needed) {
    if (!parts.includes(host)) parts.push(host);
  }
  process.env[key] = parts.join(',');
}

function loopbackGetJson(port, path, timeoutMs = 1500) {
  return new Promise((resolvePromise, rejectPromise) => {
    const req = httpRequest(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method: 'GET',
        agent: false,
        timeout: timeoutMs,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          try {
            const text = Buffer.concat(chunks).toString('utf8');
            resolvePromise(JSON.parse(text));
          } catch (err) {
            rejectPromise(err);
          }
        });
      },
    );
    req.on('error', rejectPromise);
    req.on('timeout', () => {
      req.destroy(new Error('CDP HTTP request timeout'));
    });
    req.end();
  });
}

export function readDevToolsActivePort() {
  const roaming = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming');
  const candidates = [
    join(roaming, 'Antigravity', 'DevToolsActivePort'),
    join(homedir(), 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'),
    join(homedir(), '.config', 'Antigravity', 'DevToolsActivePort'),
  ];
  for (const file of candidates) {
    try {
      if (!existsSync(file)) continue;
      const lines = readFileSync(file, 'utf8').split(/\r?\n/);
      const port = Number(lines[0]);
      if (Number.isInteger(port) && port >= 1024 && port <= 65535) {
        return { port, file };
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

/**
 * Filter real Antigravity renderer windows.
 * Excludes hidden `data:` splash pages, `devtools://`, `plugin://` sidecar iframes,
 * and our own Sidecar HTTP origin (never filters by conversation `title`!).
 */
export function filterAntigravityTargets(list, sidecarOrigin = '') {
  if (!Array.isArray(list)) return [];
  const ownOrigin = String(sidecarOrigin || '').trim().toLowerCase();
  return list.filter((t) => {
    if (!t || t.type !== 'page' || !t.webSocketDebuggerUrl) return false;
    const url = String(t.url || '').trim();
    const lower = url.toLowerCase();
    if (!url || lower === 'about:blank') return false;
    if (lower.startsWith('data:') || lower.startsWith('devtools:') || lower.startsWith('plugin:') || lower.startsWith('chrome-extension:')) {
      return false;
    }
    if (ownOrigin && lower.startsWith(ownOrigin)) return false;
    return /^https?:\/\//i.test(url) || /^file:\/\//i.test(url) || /^vscode-webview:\/\//i.test(url);
  });
}

export async function listAntigravityTargets(port = DEFAULT_DEBUG_PORT, sidecarOrigin = '') {
  try {
    const list = await loopbackGetJson(port, '/json/list', 1200);
    return filterAntigravityTargets(list, sidecarOrigin);
  } catch {
    return [];
  }
}

/**
 * Raw RFC-6455 loopback WebSocket client for single-shot CDP `Runtime.evaluate`.
 * Works identically under standalone Node AND Electron `ELECTRON_RUN_AS_NODE=1`
 * without ever routing through system HTTP_PROXY!
 */
export function evaluateEphemeral(wsUrl, expression, timeoutMs = 4500) {
  const u = new URL(wsUrl);
  const host = '127.0.0.1';
  const port = Number(u.port || 80);
  const pathAndQuery = `${u.pathname || '/'}${u.search || ''}`;
  const wsKey = randomBytes(16).toString('base64');

  return new Promise((resolvePromise, rejectPromise) => {
    let settled = false;
    let socketRef = null;

    const finish = (err, val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (socketRef) {
        try {
          socketRef.destroy();
        } catch {
          /* ignore */
        }
      }
      if (err) rejectPromise(err);
      else resolvePromise(val);
    };

    const timer = setTimeout(() => finish(new Error('CDP Runtime.evaluate timeout')), timeoutMs);

    const req = httpRequest({
      host,
      port,
      path: pathAndQuery,
      method: 'GET',
      agent: false,
      headers: {
        Host: `${host}:${port}`,
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': wsKey,
      },
    });

    req.on('error', (err) => finish(err));
    req.on('response', (res) => {
      res.resume();
      finish(new Error(`CDP WebSocket upgrade rejected (${res.statusCode})`));
    });

    req.on('upgrade', (_res, socket, head) => {
      socketRef = socket;
      socket.setNoDelay?.(true);

      let rxBuf = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
      let fragChunks = [];

      const sendFrame = (text) => {
        const payload = Buffer.from(text, 'utf8');
        const mask = randomBytes(4);
        let header;
        if (payload.length < 126) {
          header = Buffer.alloc(6);
          header[0] = 0x81;
          header[1] = 0x80 | payload.length;
          mask.copy(header, 2);
        } else if (payload.length < 65536) {
          header = Buffer.alloc(8);
          header[0] = 0x81;
          header[1] = 0x80 | 126;
          header.writeUInt16BE(payload.length, 2);
          mask.copy(header, 4);
        } else {
          header = Buffer.alloc(14);
          header[0] = 0x81;
          header[1] = 0x80 | 127;
          header.writeBigUInt64BE(BigInt(payload.length), 2);
          mask.copy(header, 10);
        }
        const masked = Buffer.allocUnsafe(payload.length);
        for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i & 3];
        socket.write(Buffer.concat([header, masked]));
      };

      const parseFrames = () => {
        while (rxBuf.length >= 2) {
          const b0 = rxBuf[0];
          const b1 = rxBuf[1];
          const fin = (b0 & 0x80) !== 0;
          const opcode = b0 & 0x0f;
          const isMasked = (b1 & 0x80) !== 0;
          let len = b1 & 0x7f;
          let offset = 2;
          if (len === 126) {
            if (rxBuf.length < 4) return;
            len = rxBuf.readUInt16BE(2);
            offset = 4;
          } else if (len === 127) {
            if (rxBuf.length < 10) return;
            len = Number(rxBuf.readBigUInt64BE(2));
            offset = 10;
          }
          const maskBytes = isMasked ? 4 : 0;
          if (rxBuf.length < offset + maskBytes + len) return;
          let body = rxBuf.subarray(offset + maskBytes, offset + maskBytes + len);
          if (isMasked) {
            const m = rxBuf.subarray(offset, offset + 4);
            const uBuf = Buffer.allocUnsafe(len);
            for (let i = 0; i < len; i++) uBuf[i] = body[i] ^ m[i & 3];
            body = uBuf;
          }
          rxBuf = rxBuf.subarray(offset + maskBytes + len);

          if (opcode === 0x08) {
            finish(new Error('CDP socket closed before response'));
            return;
          }
          if (opcode === 0x09 || opcode === 0x0a) {
            continue;
          }
          if (opcode === 0x01 || opcode === 0x00) {
            fragChunks.push(Buffer.from(body));
            if (!fin) continue;
            const text = Buffer.concat(fragChunks).toString('utf8');
            fragChunks = [];
            try {
              const msg = JSON.parse(text);
              if (msg.id !== 1) continue;
              if (msg.error) return finish(new Error(msg.error.message || 'CDP error'));
              if (msg.result?.exceptionDetails) {
                return finish(new Error(msg.result.exceptionDetails.text || 'Runtime exception'));
              }
              return finish(null, msg.result?.result?.value);
            } catch (err) {
              return finish(err);
            }
          }
        }
      };

      socket.on('data', (chunk) => {
        rxBuf = rxBuf.length === 0 ? chunk : Buffer.concat([rxBuf, chunk]);
        parseFrames();
      });
      socket.on('error', (err) => finish(err));

      sendFrame(
        JSON.stringify({
          id: 1,
          method: 'Runtime.evaluate',
          params: {
            expression,
            returnByValue: true,
            awaitPromise: false,
          },
        }),
      );
      if (rxBuf.length > 0) parseFrames();
    });

    req.end();
  });
}

export class EphemeralCdpBridge {
  constructor({ getRuntimeBundle, getConfig, onHostConfigSync, sidecarOrigin, sidecarToken, port = DEFAULT_DEBUG_PORT }) {
    this.getRuntimeBundle = getRuntimeBundle;
    this.getConfig = getConfig;
    this.onHostConfigSync = onHostConfigSync;
    this.sidecarOrigin = sidecarOrigin;
    this.sidecarToken = sidecarToken;
    this.port = port;
    this._watchTimer = null;
    this._busy = false;
    this._manuallyDetached = false;
    this.lastStatus = {
      connected: false,
      port,
      targetCount: 0,
      attachedTargets: 0,
      targets: [],
      lastError: null,
      lastSyncAt: null,
    };
  }

  resolveCandidatePorts() {
    const active = readDevToolsActivePort();
    const liveCfgPort = Number(this.getConfig?.()?.debugPort);
    const raw = [active?.port, liveCfgPort, this.port, DEFAULT_DEBUG_PORT, 9222];
    const out = [];
    for (const p of raw) {
      const n = Number(p);
      if (Number.isInteger(n) && n >= 1024 && n <= 65535 && !out.includes(n)) {
        out.push(n);
      }
    }
    return out;
  }

  resolvePort() {
    return this.resolveCandidatePorts()[0] || DEFAULT_DEBUG_PORT;
  }

  async findActiveTargets() {
    const ports = this.resolveCandidatePorts();
    for (const port of ports) {
      const targets = await listAntigravityTargets(port, this.sidecarOrigin);
      if (targets.length > 0) {
        return { port, targets };
      }
    }
    return { port: ports[0] || DEFAULT_DEBUG_PORT, targets: [] };
  }

  async inspectStatus() {
    const { port, targets } = await this.findActiveTargets();
    let attached = 0;
    for (const t of targets) {
      try {
        const isAlive = await evaluateEphemeral(
          t.webSocketDebuggerUrl,
          `Boolean(window[${JSON.stringify(DOM_IDS.globalKey)}])`,
          1200,
        );
        if (isAlive) attached += 1;
      } catch {
        /* ignore */
      }
    }
    this.lastStatus = {
      connected: targets.length > 0,
      port,
      targetCount: targets.length,
      attachedTargets: attached,
      targets: targets.map((t) => ({ id: t.id, title: t.title, url: t.url })),
      lastError: targets.length > 0 ? null : `No Antigravity CDP targets on 127.0.0.1:${port}`,
      lastSyncAt: Date.now(),
    };
    return this.lastStatus;
  }

  async attachAll({ forceReload = false } = {}) {
    this._manuallyDetached = false;
    const { port, targets } = await this.findActiveTargets();
    if (targets.length === 0) {
      this.lastStatus = {
        connected: false,
        port,
        targetCount: 0,
        attachedTargets: 0,
        targets: [],
        lastError: `Antigravity CDP port ${port} not detected. Launch Antigravity with --remote-debugging-port=${port}.`,
        lastSyncAt: Date.now(),
      };
      return this.lastStatus;
    }

    const bundle = this.getRuntimeBundle();
    if (!bundle || !bundle.trim()) {
      this.lastStatus = {
        connected: targets.length > 0,
        port,
        targetCount: targets.length,
        attachedTargets: 0,
        targets: targets.map((t) => ({ id: t.id, title: t.title, url: t.url })),
        lastError: 'Runtime bundle dist/host-runtime.js is missing. Run "npm run build" or "npm run setup" first.',
        lastSyncAt: Date.now(),
      };
      return this.lastStatus;
    }
    const cfg = this.getConfig();
    const bootExpr = `(() => {
      ${bundle}
      if (typeof window.__agyLiquidGlassBoot === 'function') {
        const api = window.__agyLiquidGlassBoot({
          sidecarOrigin: ${JSON.stringify(this.sidecarOrigin)},
          sidecarToken: ${JSON.stringify(this.sidecarToken)},
          initialConfig: ${JSON.stringify(cfg)},
          reuseIfSameVersion: ${forceReload ? 'false' : 'true'}
        });
        return { ok: true, telemetry: api.getTelemetry() };
      }
      return { ok: false, error: 'boot missing' };
    })()`;

    let attached = 0;
    let lastError = null;
    for (const target of targets) {
      try {
        const res = await evaluateEphemeral(target.webSocketDebuggerUrl, bootExpr);
        if (res?.ok) attached += 1;
        else if (res?.error) lastError = res.error;
      } catch (err) {
        lastError = err?.message || String(err);
      }
    }

    this.lastStatus = {
      connected: targets.length > 0,
      port,
      targetCount: targets.length,
      attachedTargets: attached,
      targets: targets.map((t) => ({ id: t.id, title: t.title, url: t.url })),
      lastError,
      lastSyncAt: Date.now(),
    };
    return this.lastStatus;
  }

  async pushConfig(cfg) {
    if (this._manuallyDetached) return { ok: false, updated: 0 };
    const { targets } = await this.findActiveTargets();
    if (targets.length === 0) return { ok: false, updated: 0 };

    const expr = `(() => {
      const api = window[${JSON.stringify(DOM_IDS.globalKey)}];
      if (api && typeof api.applyExternalConfig === 'function') {
        api.applyExternalConfig(${JSON.stringify(cfg)});
        return { ok: true, injected: true };
      }
      return { ok: false, injected: false };
    })()`;

    let updated = 0;
    let needsAttach = false;
    for (const t of targets) {
      try {
        const res = await evaluateEphemeral(t.webSocketDebuggerUrl, expr, 2000);
        if (res?.ok) updated += 1;
        else needsAttach = true;
      } catch {
        /* ignore */
      }
    }

    if (needsAttach && cfg.enabled !== false) {
      const st = await this.attachAll();
      return { ok: st.attachedTargets > 0, updated: st.attachedTargets };
    }
    return { ok: updated > 0, updated };
  }

  /**
   * Background auto-healing loop: attaches automatically when Antigravity opens/reloads,
   * and pulls any in-host Floating Control Center mutations (since HTTPS->HTTP fetch is blocked by Mixed Content).
   */
  startAutoSync(intervalMs = 2500) {
    if (this._watchTimer) return;
    let missStreak = 0;
    const scheduleNext = () => {
      if (this._manuallyDetached) return;
      const delay = missStreak >= 12 ? Math.max(intervalMs, 5000) : intervalMs;
      this._watchTimer = setTimeout(tick, delay);
      this._watchTimer.unref?.();
    };
    const tick = async () => {
      this._watchTimer = null;
      if (this._busy || this._manuallyDetached) {
        scheduleNext();
        return;
      }
      this._busy = true;
      try {
        const cfg = this.getConfig();
        const { port, targets } = await this.findActiveTargets();
        this.lastStatus.port = port;
        if (targets.length === 0) {
          missStreak += 1;
          this.lastStatus.connected = false;
          this.lastStatus.targetCount = 0;
          this.lastStatus.attachedTargets = 0;
          return;
        }
        missStreak = 0;
        this.lastStatus.connected = true;
        this.lastStatus.targetCount = targets.length;

        let attachedCount = 0;
        let needBoot = false;
        let needUpgrade = false;
        for (const t of targets) {
          try {
            const state = await evaluateEphemeral(
              t.webSocketDebuggerUrl,
              `(() => {
                const api = window[${JSON.stringify(DOM_IDS.globalKey)}];
                if (!api) return { mounted: false };
                const pending = typeof api.consumePendingHostPatch === 'function' ? api.consumePendingHostPatch() : null;
                return { mounted: true, version: api.version, pending };
              })()`,
              1500,
            );
            if (!state?.mounted) {
              needBoot = true;
            } else if (state.version !== PLUGIN_VERSION) {
              needBoot = true;
              needUpgrade = true;
            } else {
              attachedCount += 1;
              if (state.pending && typeof this.onHostConfigSync === 'function') {
                this.onHostConfigSync(state.pending);
              }
            }
          } catch {
            /* ignore */
          }
        }
        this.lastStatus.attachedTargets = attachedCount;
        if (needBoot && cfg.enabled !== false) {
          await this.attachAll({ forceReload: needUpgrade });
        }
      } finally {
        this._busy = false;
        scheduleNext();
      }
    };

    void tick();
  }

  stopAutoSync() {
    if (this._watchTimer) {
      clearTimeout(this._watchTimer);
      this._watchTimer = null;
    }
  }

  async detachAll() {
    this._manuallyDetached = true;
    const { targets } = await this.findActiveTargets();
    const expr = `(() => {
      const api = window[${JSON.stringify(DOM_IDS.globalKey)}];
      if (api && typeof api.destroy === 'function') {
        api.destroy();
        return true;
      }
      return false;
    })()`;
    let detached = 0;
    for (const t of targets) {
      try {
        const ok = await evaluateEphemeral(t.webSocketDebuggerUrl, expr, 2000);
        if (ok) detached += 1;
      } catch {
        /* ignore */
      }
    }
    this.lastStatus = {
      ...this.lastStatus,
      attachedTargets: 0,
      lastSyncAt: Date.now(),
    };
    return { ok: true, detached };
  }
}
