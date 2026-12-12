#!/usr/bin/env node
// Antigravity Sidecar HTTP Server & Real-Time Controller for Liquid Glass Chat Input.
// Serves the full Liquid Glass Settings Studio (aux pane & standalone browser),
// interactive Antigravity Workbench Preview, REST API, SSE real-time sync, and Ephemeral CDP Bridge.

import { execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  DEFAULT_DEBUG_PORT,
  PLUGIN_ID,
  PLUGIN_NAME,
  PLUGIN_VERSION,
  SIDECAR_URI,
} from '../../src/shared/schema.mjs';
import { ConfigStore, resolveDefaultDataDir, writeAtomicJson } from '../../src/server/store.mjs';
import { EphemeralCdpBridge } from './cdp-bridge.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = resolve(__dirname, '..', '..');
const STUDIO_HTML_PATH = join(__dirname, 'index.html');
const WORKBENCH_HTML_PATH = join(PLUGIN_ROOT, 'demo', 'index.html');
const RUNTIME_BUNDLE_PATH = join(PLUGIN_ROOT, 'dist', 'host-runtime.js');
const MAX_JSON_BYTES = 2 * 1024 * 1024;

function isAllowedCorsOrigin(originHeader = '') {
  const o = String(originHeader || '').trim();
  if (!o) return false;
  return (
    /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(o) ||
    /^(sidecar|plugin|app|vscode-webview):\/\//i.test(o)
  );
}

function buildCorsHeaders(req) {
  const origin = String(req?.headers?.origin || '').trim();
  const base = {
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Sidecar-Token',
    Vary: 'Origin',
  };
  if (isAllowedCorsOrigin(origin)) {
    base['Access-Control-Allow-Origin'] = origin;
  }
  return base;
}

function isLoopbackHost(hostHeader = '') {
  const h = String(hostHeader || '').trim().toLowerCase();
  if (!h) return true;
  if (h.startsWith('agy-liquid-glass-input--')) return true;
  return /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(h);
}

function openExternalBrowser(targetUrl) {
  let bin;
  let args;
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  if (process.platform === 'win32') {
    bin = process.env.SystemRoot ? `${process.env.SystemRoot}\\System32\\rundll32.exe` : 'rundll32.exe';
    args = ['url.dll,FileProtocolHandler', targetUrl];
  } else if (process.platform === 'darwin') {
    bin = 'open';
    args = [targetUrl];
  } else {
    bin = 'xdg-open';
    args = [targetUrl];
  }
  return new Promise((resolveLaunch) => {
    execFile(bin, args, { timeout: 6000, windowsHide: true, env }, (err) => {
      resolveLaunch({ ok: !err, url: targetUrl });
    });
  });
}

function safeTokenEquals(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a), Buffer.from(b));
  } catch {
    return false;
  }
}

function readJsonBody(req) {
  return new Promise((resolvePromise, rejectPromise) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_JSON_BYTES) {
        rejectPromise(new Error('Request body exceeds 2 MiB limit'));
        req.destroy?.();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolvePromise({});
      try {
        resolvePromise(JSON.parse(text));
      } catch {
        rejectPromise(new Error('Invalid JSON body'));
      }
    });
    req.on('error', rejectPromise);
  });
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendHtml(res, html) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(html);
}

function injectBootScript(html, bootObj) {
  const safeJson = JSON.stringify(bootObj).replace(/</g, '\\u003c');
  const script = `<script>window.__LGC_SIDECAR_BOOT__=${safeJson};</script>`;
  if (html.includes('</head>')) {
    return html.replace('</head>', `${script}\n</head>`);
  }
  return `${script}\n${html}`;
}

export async function createLiquidGlassServer(options = {}) {
  const dataDir = options.dataDir ? resolve(options.dataDir) : resolveDefaultDataDir();
  const store = new ConfigStore(dataDir);

  const authToken =
    options.token ??
    process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN ??
    process.env.ANTIGRAVITY_SIDECAR_AUTH_TOKEN ??
    process.env.ANTIGRAVITY_SIDECAR_WEB_TOKEN ??
    randomBytes(18).toString('hex');

  const requestedPort =
    options.port !== undefined
      ? Number(options.port)
      : Number(
          process.env.ANTIGRAVITY_SIDECAR_WEB_PORT ||
            process.env.ANTIGRAVITY_SIDECAR_PORT ||
            process.env.PORT ||
            0,
        );

  const sseClients = new Set();
  let serverOrigin = '';

  const getRuntimeBundle = () => {
    if (!existsSync(RUNTIME_BUNDLE_PATH)) return '';
    return readFileSync(RUNTIME_BUNDLE_PATH, 'utf8');
  };

  const cdp = new EphemeralCdpBridge({
    getRuntimeBundle,
    getConfig: () => store.getConfig(),
    onHostConfigSync: (hostCfg) => {
      store.replaceConfig(hostCfg);
    },
    sidecarOrigin: '',
    sidecarToken: authToken,
    port: store.getConfig().debugPort || DEFAULT_DEBUG_PORT,
  });

  const broadcastConfig = (cfg) => {
    const payload = `event: config\ndata: ${JSON.stringify(cfg)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(payload);
      } catch {
        sseClients.delete(res);
      }
    }
    if (options.enableAutoCdpPush !== false && options.listen !== false) {
      void cdp.pushConfig(cfg).catch(() => {});
    }
  };

  store.onChange(broadcastConfig);

  function verifyAuth(req, urlObj) {
    if (!authToken) return true;
    const hdr = String(req.headers['x-sidecar-token'] || '');
    const queryTok = String(urlObj.searchParams.get('token') || '');
    return safeTokenEquals(hdr, authToken) || safeTokenEquals(queryTok, authToken);
  }

  async function handleRequest(req, res) {
    if (!isLoopbackHost(req.headers.host)) {
      return sendJson(res, 403, { ok: false, error: 'Forbidden non-loopback Host header' });
    }

    const method = String(req.method || 'GET').toUpperCase();
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = urlObj.pathname;

    // Strict loopback/sidecar CORS headers (blocks external websites from reading local Studio/API!)
    const cors = buildCorsHeaders(req);
    if (method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }

    // 1. Studio Settings Panel HTML (Aux Pane & Standalone)
    if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
      if (!existsSync(STUDIO_HTML_PATH)) {
        return sendJson(res, 503, { ok: false, error: 'Studio bundle missing. Run npm run build.' }, cors);
      }
      const rawHtml = readFileSync(STUDIO_HTML_PATH, 'utf8');
      const html = injectBootScript(rawHtml, {
        token: authToken,
        origin: serverOrigin,
        pluginId: PLUGIN_ID,
        pluginName: PLUGIN_NAME,
        version: PLUGIN_VERSION,
        sidecarUri: SIDECAR_URI,
      });
      return sendHtml(res, html);
    }

    // 2. Interactive Antigravity Multi-Conversation Workbench Preview
    if (method === 'GET' && (pathname === '/workbench' || pathname === '/workbench/')) {
      if (!existsSync(WORKBENCH_HTML_PATH)) {
        return sendJson(res, 404, { ok: false, error: 'Workbench preview not found' }, cors);
      }
      const rawHtml = readFileSync(WORKBENCH_HTML_PATH, 'utf8');
      const html = injectBootScript(rawHtml, {
        token: authToken,
        origin: serverOrigin,
      });
      return sendHtml(res, html);
    }

    // 3. Compiled Host Runtime Script
    if (method === 'GET' && pathname === '/dist/host-runtime.js') {
      const code = getRuntimeBundle();
      if (!code) return sendJson(res, 404, { ok: false, error: 'Run npm run build first' }, cors);
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
        ...cors,
      });
      res.end(code);
      return;
    }

    // 4. Health & Status
    if (method === 'GET' && (pathname === '/healthz' || pathname === '/api/status')) {
      return sendJson(
        res,
        200,
        {
          ok: true,
          pluginId: PLUGIN_ID,
          pluginName: PLUGIN_NAME,
          version: PLUGIN_VERSION,
          origin: serverOrigin,
          dataDir,
          activePresetId: store.getConfig().activePresetId,
          enabled: store.getConfig().enabled,
          cdp: cdp.lastStatus,
        },
        cors,
      );
    }

    // 5. SSE Real-time Config Stream
    if (method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        ...cors,
      });
      res.write(`event: config\ndata: ${JSON.stringify(store.getConfig())}\n\n`);
      sseClients.add(res);
      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
          sseClients.delete(res);
        }
      }, 25000);
      keepAlive.unref?.();
      req.on?.('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
      });
      return;
    }

    // 6. Read Config & Presets
    if (method === 'GET' && pathname === '/api/config') {
      return sendJson(res, 200, { ok: true, config: store.getConfig() }, cors);
    }
    if (method === 'GET' && pathname === '/api/presets') {
      return sendJson(res, 200, { ok: true, presets: store.listPresets(), activePresetId: store.getConfig().activePresetId }, cors);
    }
    if (method === 'GET' && pathname === '/api/export') {
      return sendJson(res, 200, store.exportBundle(), cors);
    }

    // All mutation routes require auth token
    if (!verifyAuth(req, urlObj)) {
      return sendJson(res, 401, { ok: false, error: 'Unauthorized: invalid or missing X-Sidecar-Token' }, cors);
    }

    try {
      if (method === 'POST' && pathname === '/api/config') {
        const body = await readJsonBody(req);
        const config = body.replace === true ? store.replaceConfig(body.config || body) : store.updateConfig(body);
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'POST' && pathname === '/api/config/reset') {
        const config = store.resetDefaults();
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'POST' && pathname === '/api/presets/apply') {
        const body = await readJsonBody(req);
        const config = store.applyPreset(body.presetId || body.id);
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'POST' && pathname === '/api/presets/custom') {
        const body = await readJsonBody(req);
        const result = store.createCustomPreset(body);
        return sendJson(res, 201, { ok: true, ...result }, cors);
      }

      if (method === 'PATCH' && pathname.startsWith('/api/presets/custom/')) {
        const id = decodeURIComponent(pathname.slice('/api/presets/custom/'.length));
        const body = await readJsonBody(req);
        const config = store.renameCustomPreset(id, body.name, body.description);
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'DELETE' && pathname.startsWith('/api/presets/custom/')) {
        const id = decodeURIComponent(pathname.slice('/api/presets/custom/'.length));
        const config = store.deleteCustomPreset(id);
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'POST' && pathname === '/api/import') {
        const body = await readJsonBody(req);
        const config = store.importBundle(body);
        return sendJson(res, 200, { ok: true, config }, cors);
      }

      if (method === 'POST' && pathname === '/api/host/inspect') {
        const status = await cdp.inspectStatus();
        return sendJson(res, 200, { ok: true, cdp: status }, cors);
      }

      if (method === 'POST' && pathname === '/api/host/attach') {
        const body = await readJsonBody(req);
        const status = await cdp.attachAll({ forceReload: Boolean(body?.forceReload) });
        return sendJson(res, 200, { ok: true, cdp: status }, cors);
      }

      if (method === 'POST' && pathname === '/api/open-workbench') {
        const url = `${serverOrigin}/workbench?token=${encodeURIComponent(authToken)}`;
        const result = await openExternalBrowser(url);
        return sendJson(res, 200, { ...result }, cors);
      }

      if (method === 'POST' && pathname === '/api/host/detach') {
        const result = await cdp.detachAll();
        return sendJson(res, 200, { ok: true, ...result, cdp: cdp.lastStatus }, cors);
      }
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err?.message || String(err) }, cors);
    }

    return sendJson(res, 404, { ok: false, error: `Route not found: ${method} ${pathname}` }, cors);
  }

  let httpServer = null;
  let actualPort = 0;

  if (options.listen !== false) {
    httpServer = createServer((req, res) => {
      handleRequest(req, res).catch((err) => {
        if (!res.headersSent) {
          sendJson(res, 500, { ok: false, error: err?.message || String(err) });
        }
      });
    });

    await new Promise((resolveListen, rejectListen) => {
      httpServer.once('error', rejectListen);
      httpServer.listen(requestedPort, '127.0.0.1', () => {
        const addr = httpServer.address();
        actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort;
        serverOrigin = `http://127.0.0.1:${actualPort}`;
        cdp.sidecarOrigin = serverOrigin;
        resolveListen();
      });
    });

    if (options.writeServerInfo !== false) {
      writeAtomicJson(join(dataDir, 'server_info.json'), {
        plugin: PLUGIN_ID,
        version: PLUGIN_VERSION,
        pid: process.pid,
        port: actualPort,
        origin: serverOrigin,
        token: authToken,
        startedAt: Date.now(),
      });
    }

    if (options.enableAutoCdpSync === true) {
      cdp.startAutoSync(2500);
    }
  } else {
    serverOrigin = 'http://127.0.0.1:0';
    cdp.sidecarOrigin = serverOrigin;
  }

  // In-process request injector for fast zero-port tests
  const inject = async ({ method = 'GET', url = '/', headers = {}, body = null } = {}) => {
    const hdrs = { host: '127.0.0.1:0' };
    for (const [k, v] of Object.entries(headers || {})) hdrs[k.toLowerCase()] = String(v);
    let buf = Buffer.alloc(0);
    if (body !== null && body !== undefined) {
      buf = typeof body === 'string' ? Buffer.from(body, 'utf8') : Buffer.from(JSON.stringify(body), 'utf8');
      if (!hdrs['content-type']) hdrs['content-type'] = 'application/json';
    }
    const req = Readable.from(buf.length ? [buf] : []);
    req.method = method.toUpperCase();
    req.url = url;
    req.headers = hdrs;

    let statusCode = 200;
    const outHeaders = {};
    const chunks = [];
    let resolveDone;
    const done = new Promise((r) => (resolveDone = r));
    const res = {
      headersSent: false,
      writeHead(code, h = {}) {
        statusCode = code;
        this.headersSent = true;
        for (const [k, v] of Object.entries(h)) outHeaders[k.toLowerCase()] = v;
        return this;
      },
      write(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        return true;
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        const text = Buffer.concat(chunks).toString('utf8');
        resolveDone({
          statusCode,
          headers: outHeaders,
          text,
          json: () => JSON.parse(text),
        });
      },
    };
    await handleRequest(req, res);
    return done;
  };

  return {
    port: actualPort,
    origin: serverOrigin,
    token: authToken,
    dataDir,
    store,
    cdp,
    inject,
    async close() {
      cdp.stopAutoSync();
      for (const r of sseClients) {
        try {
          r.end();
        } catch {
          /* ignore */
        }
      }
      sseClients.clear();
      if (httpServer) {
        await new Promise((r) => httpServer.close(() => r()));
        httpServer = null;
      }
    },
  };
}

function isMainEntry() {
  if (!process.argv[1]) return false;
  try {
    return import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
  } catch {
    return false;
  }
}

if (isMainEntry()) {
  const srv = await createLiquidGlassServer({ enableAutoCdpSync: true });
  console.log(`[liquid_glass_studio] listening on ${srv.origin} (pid=${process.pid})`);
  console.log(`[liquid_glass_studio] Settings Studio: ${srv.origin}/?token=${srv.token}`);
  console.log(`[liquid_glass_studio] Workbench Preview: ${srv.origin}/workbench?token=${srv.token}`);

  const shutdown = () => {
    void srv.close().finally(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
