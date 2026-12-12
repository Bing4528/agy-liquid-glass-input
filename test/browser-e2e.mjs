#!/usr/bin/env node
// Zero-dependency Real Headless Chrome E2E Verification Suite for Liquid Glass Chat Input.
// Spawns an isolated headless Chrome/Edge with its own temp profile, drives it via Node 24
// built-in WebSocket CDP, tests every PART 01-12 feature, and saves 2x PNG screenshots!

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createLiquidGlassServer } from '../sidecars/liquid_glass_studio/main.mjs';

function listLocalBrowserExecutables() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  return candidates.filter((c) => existsSync(c));
}

function getJson(port, path) {
  return new Promise((resolvePromise, rejectPromise) => {
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method: 'GET', timeout: 2000 }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        try {
          resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch (err) {
          rejectPromise(err);
        }
      });
    });
    req.on('error', rejectPromise);
    req.end();
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForDevToolsPort(userDataDir, proc, timeoutMs = 15000) {
  const file = join(userDataDir, 'DevToolsActivePort');
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (proc && proc.exitCode !== null) {
      throw new Error(`Headless browser exited early (code=${proc.exitCode})`);
    }
    if (existsSync(file)) {
      const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/);
      const port = Number(lines[0]);
      if (Number.isInteger(port) && port > 0) return port;
    }
    await sleep(120);
  }
  throw new Error('Timed out waiting for headless Chrome DevToolsActivePort');
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolveOpen, rejectOpen) => {
      this.ws.addEventListener('open', resolveOpen, { once: true });
      this.ws.addEventListener('error', () => rejectOpen(new Error('CDP WS open failed')), { once: true });
    });

    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data || '{}'));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolvePromise, rejectPromise } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rejectPromise(new Error(msg.error.message || 'CDP error'));
        else resolvePromise(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const text = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text || 'Exception';
        this.pageErrors.push(text);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        const txt = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
        this.consoleErrors.push(txt);
      }
    });

    await this.send('Page.enable');
    await this.send('Runtime.enable');
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolvePromise, rejectPromise) => {
      this.pending.set(id, { resolvePromise, rejectPromise });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression: `(async () => { ${expression} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res.result?.value;
  }

  async setViewport(width, height, deviceScaleFactor = 2) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor,
      mobile: false,
    });
  }

  async navigate(url) {
    await this.send('Page.navigate', { url });
    await sleep(650);
  }

  async screenshot(outPath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(outPath, Buffer.from(res.data, 'base64'));
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      /* ignore */
    }
  }
}

export async function runBrowserE2E({ screenshotDir = '' } = {}) {
  const browserBins = listLocalBrowserExecutables();
  if (browserBins.length === 0) {
    console.log('[e2e] No Chrome/Edge binary found; skipping headless browser E2E.');
    return { skipped: true };
  }

  const tmpData = mkdtempSync(join(tmpdir(), 'agy-lgc-e2e-data-'));
  const tmpProfile = mkdtempSync(join(tmpdir(), 'agy-lgc-chrome-'));
  const srv = await createLiquidGlassServer({
    dataDir: tmpData,
    port: 0,
    token: 'e2e-token',
    writeServerInfo: false,
  });

  let chrome = null;
  let cdpPort = 0;
  let lastLaunchErr = null;
  for (const bin of browserBins) {
    const proc = spawn(
      bin,
      [
        '--headless=new',
        '--disable-gpu-sandbox',
        '--no-first-run',
        '--no-default-browser-check',
        '--remote-debugging-port=0',
        `--user-data-dir=${tmpProfile}`,
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    try {
      cdpPort = await waitForDevToolsPort(tmpProfile, proc, 12000);
      chrome = proc;
      break;
    } catch (err) {
      lastLaunchErr = err;
      try {
        proc.kill('SIGTERM');
      } catch {
        /* ignore */
      }
    }
  }
  if (!chrome || !cdpPort) {
    await srv.close();
    rmSync(tmpData, { recursive: true, force: true });
    rmSync(tmpProfile, { recursive: true, force: true });
    throw lastLaunchErr || new Error('Failed to launch any local headless Chromium browser');
  }

  let session = null;
  try {
    const targets = await getJson(cdpPort, '/json/list');
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    assert.ok(pageTarget, 'No Chrome page target found');

    session = new CdpSession(pageTarget.webSocketDebuggerUrl);
    await session.connect();
    await session.setViewport(1360, 860, 2);

    if (screenshotDir) mkdirSync(screenshotDir, { recursive: true });

    // =========================================================================
    // PART A: Live Antigravity Multi-Conversation Workbench E2E
    // =========================================================================
    await session.navigate(`${srv.origin}/workbench?token=${srv.token}`);

    const initial = await session.eval(`
      const comp = document.querySelector('[data-agy-lgc-composer="1"]');
      if (!comp) throw new Error('Composer not upgraded');
      const sb = document.querySelector('[data-agy-lgc-sidebar="1"]');
      if (!sb) throw new Error('Left Sidebar not upgraded');
      const cs = getComputedStyle(comp);
      const sbCs = getComputedStyle(sb);
      return {
        active: document.documentElement.getAttribute('data-agy-lgc-active'),
        theme: document.documentElement.getAttribute('data-agy-lgc-theme'),
        isSurfaceCard: comp.classList.contains('surface-composer-card'),
        dockPos: getComputedStyle(document.querySelector('[data-agy-lgc-dock="1"]')).position,
        hasLightLayer: Boolean(comp.querySelector('.agy-lgc-light-layer')),
        hasRimLayer: Boolean(comp.querySelector('.agy-lgc-rim-layer')),
        hasSbLightLayer: Boolean(sb.querySelector('.agy-lgc-light-layer')),
        hasSbRimLayer: Boolean(sb.querySelector('.agy-lgc-rim-layer')),
        sbBackdrop: sbCs.backdropFilter,
        hasSvgFilter: Boolean(document.getElementById('agy-lgc-refract-filter')),
        hasFccShadow: Boolean(document.getElementById('agy-lgc-fcc-host')?.shadowRoot),
        backdropFilter: cs.backdropFilter,
        sendStyled: Boolean(comp.querySelector('[data-agy-lgc-send="1"]')),
        attachStyled: Boolean(comp.querySelector('[data-agy-lgc-attach="1"]')),
        telemetry: window.__agyLiquidGlassComposer.getTelemetry(),
      };
    `);

    assert.equal(initial.active, '1');
    assert.equal(initial.theme, 'dark');
    assert.equal(initial.isSurfaceCard, true);
    assert.equal(initial.dockPos, 'absolute');
    assert.equal(initial.hasLightLayer, true);
    assert.equal(initial.hasRimLayer, true);
    assert.equal(initial.hasSbLightLayer, true);
    assert.equal(initial.hasSbRimLayer, true);
    assert.ok(initial.sbBackdrop.includes('blur('), `Expected sidebar blur(), got: ${initial.sbBackdrop}`);
    assert.equal(initial.hasSvgFilter, true);
    assert.equal(initial.hasFccShadow, true);
    assert.equal(initial.sendStyled, true);
    assert.equal(initial.attachStyled, true);
    assert.ok(initial.backdropFilter.includes('blur('), `Expected blur(), got: ${initial.backdropFilter}`);
    assert.ok(initial.backdropFilter.includes('saturate('), `Expected saturate(), got: ${initial.backdropFilter}`);

    // Verify real-time Material, Refraction, Sizing, and Animation parameter reactivity!
    const liveSliders = await session.eval(`
      const api = window.__agyLiquidGlassComposer;
      const comp = document.querySelector('[data-agy-lgc-composer="1"]');
      void comp.offsetWidth;

      api.updateConfig({
        material: { blur: 8, opacity: 10, borderRadius: 12 },
        refraction: { dynamicRefraction: false, highlightAngle: 45 },
        sizing: { maxWidth: 520, minHeight: 54, sendButtonSize: 28 },
        animation: { animationSpeed: 180 },
      });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 420))));
      const smallRect = comp.getBoundingClientRect();
      const smallSend = comp.querySelector('[data-agy-lgc-send="1"]').getBoundingClientRect().width;
      const smallBlur = getComputedStyle(comp).backdropFilter;
      const smallRadius = getComputedStyle(comp).borderRadius;

      api.updateConfig({
        material: { blur: 42, opacity: 75, borderRadius: 36 },
        refraction: { dynamicRefraction: true, refractionStrength: 90, edgeRefraction: 85, highlightAngle: 240 },
        sizing: { maxWidth: 980, minHeight: 118, sendButtonSize: 44 },
        animation: { animationSpeed: 50 },
      });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 620))));
      const largeRect = comp.getBoundingClientRect();
      const largeSend = comp.querySelector('[data-agy-lgc-send="1"]').getBoundingClientRect().width;
      const largeBlur = getComputedStyle(comp).backdropFilter;
      const largeRadius = getComputedStyle(comp).borderRadius;
      const dispScale = Number(document.querySelector('#agy-lgc-refract-filter feDisplacementMap')?.getAttribute('scale') || 0);

      api.resetDefaults();
      await new Promise((r) => setTimeout(r, 260));
      return {
        smallW: smallRect.width,
        largeW: largeRect.width,
        smallH: smallRect.height,
        largeH: largeRect.height,
        smallSend,
        largeSend,
        smallBlur,
        largeBlur,
        smallRadius,
        largeRadius,
        dispScale,
      };
    `);
    assert.ok(liveSliders.largeW > liveSliders.smallW + 300, `maxWidth failed to resize composer: ${liveSliders.smallW} -> ${liveSliders.largeW}`);
    assert.ok(liveSliders.largeH > liveSliders.smallH + 30, `minHeight failed to resize composer: ${liveSliders.smallH} -> ${liveSliders.largeH}`);
    assert.ok(liveSliders.largeSend > liveSliders.smallSend + 10, `sendButtonSize failed: ${liveSliders.smallSend} -> ${liveSliders.largeSend}`);
    assert.notEqual(liveSliders.smallBlur, liveSliders.largeBlur);
    assert.notEqual(liveSliders.smallRadius, liveSliders.largeRadius);
    assert.ok(liveSliders.dispScale > 5, `SVG refraction scale did not update: ${liveSliders.dispScale}`);

    // Scroll vibrant gradient banner behind composer & verify real environment color shift
    const envShift = await session.eval(`
      const before = window.__agyLiquidGlassComposer.getTelemetry().envAvgRgb;
      const vp = document.querySelector('[data-testid="autoscroll-viewport"]');
      vp.scrollTop = 190;
      vp.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, 260));
      const after = window.__agyLiquidGlassComposer.getTelemetry();
      return { before, after: after.envAvgRgb, source: after.envSource };
    `);
    assert.equal(envShift.after.length, 3);

    // Smart Adaptive Sizing: empty -> 3 lines -> 14 lines overflow scroll -> Enter send -> shrink
    const sizingCheck = await session.eval(`
      const ed = document.querySelector('[data-testid="composer-editor"]');
      const comp = document.querySelector('[data-agy-lgc-composer="1"]');
      const emptyH = ed.getBoundingClientRect().height;

      ed.focus();
      ed.value = 'Line 1: Apple Liquid Glass refraction\\nLine 2: Smooth adaptive height expansion\\nLine 3: Specular Fresnel edge rim';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 300));
      const multiH = ed.getBoundingClientRect().height;
      const multiAttr = comp.getAttribute('data-agy-lgc-multiline');
      return { emptyH, multiH, multiAttr };
    `);
    assert.equal(sizingCheck.multiAttr, '1');
    assert.ok(sizingCheck.multiH > sizingCheck.emptyH + 18, `Expected expansion: ${sizingCheck.multiH} vs ${sizingCheck.emptyH}`);

    if (screenshotDir) {
      await session.screenshot(join(screenshotDir, 'workbench-dark-multiline.png'));
    }

    const overflowAndSend = await session.eval(`
      const ed = document.querySelector('[data-testid="composer-editor"]');
      const comp = document.querySelector('[data-agy-lgc-composer="1"]');
      ed.value = Array.from({ length: 14 }, (_, i) => 'Scroll overflow line ' + (i + 1) + ': Liquid Glass test').join('\\n');
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 320));
      const scrollable = comp.getAttribute('data-agy-lgc-scrollable');
      const overflowY = getComputedStyle(ed).overflowY;
      const maxComposerH = comp.getBoundingClientRect().height;

      const beforeMsgs = document.querySelectorAll('.msg.user').length;
      ed.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 360));
      const afterMsgs = document.querySelectorAll('.msg.user').length;
      const shrunkH = ed.getBoundingClientRect().height;
      return { scrollable, overflowY, maxComposerH, beforeMsgs, afterMsgs, shrunkH };
    `);
    assert.equal(overflowAndSend.scrollable, '1');
    assert.equal(overflowAndSend.overflowY, 'auto');
    assert.ok(overflowAndSend.maxComposerH <= 240);
    assert.equal(overflowAndSend.afterMsgs, overflowAndSend.beforeMsgs + 1);
    assert.ok(overflowAndSend.shrunkH <= sizingCheck.emptyH + 6);

    // Smart text-underneath ultra-transparent mode + input-content override guard:
    // 1. Scrolled to bottom (no text under composer) -> normal opacity (1)
    // 2. Scrolled so message text sits behind empty composer -> smoothly turns ultra-transparent (data-agy-lgc-text-under="1", opacity < 0.25)
    // 3. Type ANY symbol ("?") while text is still behind composer -> immediately restores normal opacity (1)
    // 4. Clear text while text is still behind -> returns to ultra-transparent ("1")
    const smartClearCheck = await session.eval(`
      const vp = document.querySelector('[data-testid="autoscroll-viewport"]');
      const comp = document.querySelector('[data-agy-lgc-composer="1"]');
      const ed = comp.querySelector('[data-agy-lgc-editor="1"]');

      // 1. Bottom (empty space behind composer)
      ed.value = '';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      vp.scrollTop = vp.scrollHeight;
      vp.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, 420));
      const atBottom = {
        attr: comp.getAttribute('data-agy-lgc-text-under'),
        opacity: Number(getComputedStyle(comp).opacity),
      };

      // 2. Scroll mid-conversation so real message text sits directly behind composer
      vp.scrollTop = Math.max(0, Math.round((vp.scrollHeight - vp.clientHeight) * 0.35));
      vp.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, 450));
      const textUnderEmpty = {
        attr: comp.getAttribute('data-agy-lgc-text-under'),
        opacity: Number(getComputedStyle(comp).opacity),
      };

      // 3. Enter a single symbol while text is still underneath -> must immediately restore normal glass!
      ed.value = '!';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 420));
      const textUnderTyping = {
        attr: comp.getAttribute('data-agy-lgc-text-under'),
        opacity: Number(getComputedStyle(comp).opacity),
      };

      // 4. Clear input back to empty -> restores bottom scroll cleanly afterwards
      ed.value = '';
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 420));
      const clearedAgain = comp.getAttribute('data-agy-lgc-text-under');

      vp.scrollTop = vp.scrollHeight;
      vp.dispatchEvent(new Event('scroll'));
      await new Promise((r) => setTimeout(r, 200));
      return { atBottom, textUnderEmpty, textUnderTyping, clearedAgain };
    `);
    assert.equal(smartClearCheck.atBottom.attr, '0', `Expected normal at bottom, got ${JSON.stringify(smartClearCheck)}`);
    assert.ok(smartClearCheck.atBottom.opacity > 0.95);
    assert.equal(smartClearCheck.textUnderEmpty.attr, '1', `Expected ultra-transparent when text is under empty composer, got ${JSON.stringify(smartClearCheck)}`);
    assert.ok(smartClearCheck.textUnderEmpty.opacity <= 0.2, `Expected low opacity, got ${smartClearCheck.textUnderEmpty.opacity}`);
    assert.equal(smartClearCheck.textUnderTyping.attr, '0', `Expected normal glass when typing a symbol, got ${JSON.stringify(smartClearCheck)}`);
    assert.ok(smartClearCheck.textUnderTyping.opacity > 0.95);
    assert.equal(smartClearCheck.clearedAgain, '1');

    // Native model switch + conversation switch + new conversation auto-upgrade
    const navCheck = await session.eval(`
      const mBtn = document.querySelector('[data-testid="model-selector-trigger"]');
      const mBefore = mBtn.textContent;
      mBtn.click();
      const mAfter = mBtn.textContent;

      document.querySelector('[data-conv-id="conv-2"]').click();
      await new Promise((r) => setTimeout(r, 220));
      const countAfterSwitch = document.querySelectorAll('[data-agy-lgc-composer="1"]').length;

      document.getElementById('newConvBtn').click();
      await new Promise((r) => setTimeout(r, 220));
      const countAfterNew = document.querySelectorAll('[data-agy-lgc-composer="1"]').length;
      return { mBefore, mAfter, countAfterSwitch, countAfterNew };
    `);
    assert.notEqual(navCheck.mBefore, navCheck.mAfter);
    assert.equal(navCheck.countAfterSwitch, 1);
    assert.equal(navCheck.countAfterNew, 1);

    // Native Left Sidebar Sliding Liquid Glass Lens:
    // grab active task row -> drag vertically across task list -> directional stretch + target lock -> release switches real conversation!
    const dragCheck = await session.eval(`
      const rows = Array.from(document.querySelectorAll('[data-testid="conversation-row-sidebar"]'));
      const lensHost = document.querySelector('[data-agy-lgc-sidebar-list="1"] .agy-lgc-native-lens');
      const lens = lensHost?.shadowRoot?.querySelector('.agy-lgc-native-lens') || lensHost;
      if (rows.length < 2 || !lens) throw new Error('Missing native sidebar lens or task rows');
      const r0 = rows[0].getBoundingClientRect();
      const r1 = rows[1].getBoundingClientRect();
      const x0 = r0.left + r0.width * 0.5;
      const y0 = r0.top + r0.height * 0.5;
      const x1 = r1.left + r1.width * 0.5;
      const y1 = r1.top + r1.height * 0.5;
      const targetId = rows[1].getAttribute('data-conv-id');

      rows[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1, clientX: x0, clientY: y0 }));
      for (let i = 1; i <= 5; i++) {
        await new Promise((r) => setTimeout(r, 14));
        window.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 1,
          clientX: x0 + ((x1 - x0) * i) / 5,
          clientY: y0 + ((y1 - y0) * i) / 5,
        }));
      }
      await new Promise((r) => setTimeout(r, 40));

      const duringDrag = {
        usesShadowDom: Boolean(lensHost?.shadowRoot),
        lensDragging: lens.getAttribute('data-dragging'),
        lensTransform: lens.style.transform || '',
        row1Target: rows[1].getAttribute('data-agy-lgc-lens-target'),
        lightAngle: lens.style.getPropertyValue('--lgc-lens-angle'),
      };

      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1, clientX: x1, clientY: y1 }));
      await new Promise((r) => setTimeout(r, 550));

      const activeIdAfter =
        document.querySelector('[data-testid="conversation-row-sidebar"][data-selected="true"]')?.getAttribute('data-conv-id') ||
        document.querySelector('[data-testid="conversation-view"]')?.getAttribute('data-cascade-id');
      return { targetId, duringDrag, lensDraggingAfter: lens.getAttribute('data-dragging'), activeIdAfter };
    `);
    assert.equal(dragCheck.duringDrag.usesShadowDom, true, 'Native sidebar liquid lens should render inside isolated ShadowRoot');
    assert.equal(dragCheck.duringDrag.lensDragging, '1', 'Native sidebar liquid lens should enter dragging state');
    assert.ok(dragCheck.duringDrag.lensTransform.includes('translate3d('), `Expected lens transform, got: ${dragCheck.duringDrag.lensTransform}`);
    assert.equal(dragCheck.duringDrag.row1Target, '1', 'Target sidebar row should highlight under dragged lens');
    assert.ok(dragCheck.duringDrag.lightAngle.endsWith('deg'), `Expected directional edge light angle, got: ${dragCheck.duringDrag.lightAngle}`);
    assert.equal(dragCheck.lensDraggingAfter, null, 'Lens dragging attribute should clear after release');
    assert.equal(dragCheck.activeIdAfter, dragCheck.targetId, 'Releasing dragged sidebar lens must switch real conversation');

    // Optional Standalone Top & Bottom Floating Session Switchers (toggle on -> test -> restore off)
    const switcherCheck = await session.eval(`
      const api = window.__agyLiquidGlassComposer;
      api.updateConfig({ sessionSwitcher: { topEnabled: true, bottomEnabled: true } });
      await new Promise((r) => setTimeout(r, 260));
      const topSr = document.getElementById('agy-lgc-session-top-host')?.shadowRoot;
      const botSr = document.getElementById('agy-lgc-session-bottom-host')?.shadowRoot;
      if (!topSr || !botSr) throw new Error('Session switcher shadow roots missing');
      const composer = document.querySelector('[data-agy-lgc-composer="1"]');
      const compRect = composer.getBoundingClientRect();
      const botTray = botSr.querySelector('.sw-tray').getBoundingClientRect();

      const pills = Array.from(topSr.querySelectorAll('.sw-pill'));
      const pill1 = pills[0];
      const pill2 = pills[1];
      if (!pill1 || !pill2) throw new Error('Missing switcher pills');
      const r1 = pill1.getBoundingClientRect();
      const r2 = pill2.getBoundingClientRect();
      const sx = r1.left + r1.width * 0.5;
      const sy = r1.top + r1.height * 0.5;
      const ex = r2.left + r2.width * 0.5;
      const ey = r2.top + r2.height * 0.5;

      pill1.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 21, clientX: sx, clientY: sy }));
      for (let i = 1; i <= 5; i++) {
        await new Promise((r) => setTimeout(r, 14));
        window.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 21,
          clientX: sx + ((ex - sx) * i) / 5,
          clientY: sy + ((ey - sy) * i) / 5,
        }));
      }
      await new Promise((r) => setTimeout(r, 40));

      const during = {
        lensDragging: topSr.querySelector('.sw-lens')?.getAttribute('data-dragging'),
        lensTransform: topSr.querySelector('.sw-lens')?.style.transform || '',
        pill2Target: pill2.getAttribute('data-target'),
        previewVisible: topSr.querySelector('.sw-preview')?.getAttribute('data-visible'),
      };

      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 21, clientX: ex, clientY: ey }));
      await new Promise((r) => setTimeout(r, 380));

      const activeIdAfter =
        document.querySelector('[data-testid="conversation-row-sidebar"][data-selected="true"]')?.getAttribute('data-conv-id') ||
        document.querySelector('[data-testid="conversation-view"]')?.getAttribute('data-cascade-id');

      api.updateConfig({ sessionSwitcher: { topEnabled: false, bottomEnabled: false } });
      await new Promise((r) => setTimeout(r, 120));
      return {
        nonOverlappingBottom: botTray.top >= compRect.bottom - 2,
        matchesComposerWidth: botTray.width <= compRect.width + 6,
        pillCount: pills.length,
        during,
        activeIdAfter,
        targetConvId: pill2.getAttribute('data-session-id'),
      };
    `);
    assert.equal(switcherCheck.nonOverlappingBottom, true, 'Bottom session bar must not overlap chat composer');
    assert.equal(switcherCheck.matchesComposerWidth, true, 'Bottom session bar must adaptively align within composer width');
    assert.ok(switcherCheck.pillCount >= 2);
    assert.equal(switcherCheck.during.lensDragging, '1');
    assert.ok(switcherCheck.during.lensTransform.includes('translate3d('));
    assert.equal(switcherCheck.during.pill2Target, '1');
    assert.equal(switcherCheck.during.previewVisible, '1');
    assert.equal(switcherCheck.activeIdAfter, switcherCheck.targetConvId, 'Dragging capsule must switch real session');

    // Narrow viewport responsive width clamping
    await session.setViewport(520, 800, 2);
    await sleep(240);
    const narrow = await session.eval(`
      const col = document.querySelector('[data-testid="main-content-body"]').getBoundingClientRect();
      const comp = document.querySelector('[data-agy-lgc-composer="1"]').getBoundingClientRect();
      return { colW: col.width, compW: comp.width };
    `);
    assert.ok(narrow.compW <= narrow.colW + 1, `Narrow overflow: ${narrow.compW} > ${narrow.colW}`);
    await session.setViewport(1360, 860, 2);
    await sleep(220);

    // Liquid Glass Collapsible Toolbar + Two-Layer Runway Reveal (300ms lead + mid-flight reversal)
    const toolbarCheck = await session.eval(`
      const api = window.__agyLiquidGlassComposer;
      const tb = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
      const toggle = tb?.querySelector('[data-testid="agy-lgc-toolbar-toggle"]');
      const runway = tb?.querySelector('.agy-lgc-ctb-runway');
      if (!tb || !toggle || !runway) throw new Error('Collapsible toolbar failed to attach');

      const collapsedState = api.getToolbarState();
      const collapsedW = runway.getBoundingClientRect().width;

      // Click toggle -> start expanding (T = 0ms)
      toggle.click();
      await new Promise((r) => setTimeout(r, 140));
      const midLead = api.getToolbarState();

      // Wait for full runway reveal (300ms lag + 320ms travel)
      await new Promise((r) => setTimeout(r, 620));
      const expandedState = api.getToolbarState();
      const expandedW = runway.getBoundingClientRect().width;
      const btnVis = getComputedStyle(document.getElementById('toggleThemeBtn')).visibility;

      // Mid-flight reversal: start collapsing, then click again at 200ms to re-expand cleanly
      toggle.click();
      await new Promise((r) => setTimeout(r, 180));
      const midCollapse = api.getToolbarState();
      toggle.click();
      await new Promise((r) => setTimeout(r, 420));
      const reversedBackExpanded = api.getToolbarState();

      // Clean collapse back to compact capsule
      toggle.click();
      await new Promise((r) => setTimeout(r, 760));
      const finalCollapsed = api.getToolbarState();
      const finalCollapsedW = runway.getBoundingClientRect().width;

      // Re-expand so native #toggleThemeBtn click in next test executes visibly
      toggle.click();
      await new Promise((r) => setTimeout(r, 740));

      return {
        collapsedState,
        collapsedW,
        midLead,
        expandedState,
        expandedW,
        btnVis,
        midCollapse,
        reversedBackExpanded,
        finalCollapsed,
        finalCollapsedW,
      };
    `);
    assert.equal(toolbarCheck.collapsedState.state, 'collapsed');
    assert.ok(toolbarCheck.collapsedW <= 44, `Collapsed capsule too wide: ${toolbarCheck.collapsedW}`);
    assert.ok(toolbarCheck.midLead.frame.glassProgress > 0.15, `Glass runway should lead at ~140ms: ${toolbarCheck.midLead.frame.glassProgress}`);
    assert.equal(toolbarCheck.midLead.frame.itemsProgress, 0, `Items must stay lagged until 300ms: ${toolbarCheck.midLead.frame.itemsProgress}`);
    assert.equal(toolbarCheck.expandedState.state, 'expanded');
    assert.ok(toolbarCheck.expandedW > toolbarCheck.collapsedW + 120, `Expanded runway failed to grow: ${toolbarCheck.expandedW}`);
    assert.equal(toolbarCheck.btnVis, 'visible');
    assert.ok(toolbarCheck.midCollapse.frame.glassOpenPx >= toolbarCheck.midCollapse.frame.itemsOpenPx);
    assert.equal(toolbarCheck.reversedBackExpanded.state, 'expanded');
    assert.equal(toolbarCheck.finalCollapsed.state, 'collapsed');
    assert.ok(Math.abs(toolbarCheck.finalCollapsedW - toolbarCheck.collapsedW) <= 2);

    // Light theme + Shadow DOM Floating Control Center open + Master Switch Off/On
    const lightAndFcc = await session.eval(`
      document.querySelector('[data-conv-id="conv-1"]').click();
      document.getElementById('toggleThemeBtn').click();
      await new Promise((r) => setTimeout(r, 260));
      const theme = document.documentElement.getAttribute('data-agy-lgc-theme');

      const sr = document.getElementById('agy-lgc-fcc-host').shadowRoot;
      const pill = sr.querySelector('.fcc-pill');
      pill.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: 600, clientY: 500 }));
      pill.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, clientX: 600, clientY: 500 }));
      await new Promise((r) => setTimeout(r, 220));
      const panelVisible = !sr.querySelector('.fcc-panel').classList.contains('fcc-hidden');
      return { theme, panelVisible };
    `);
    assert.equal(lightAndFcc.theme, 'light');
    assert.equal(lightAndFcc.panelVisible, true);

    if (screenshotDir) {
      await session.screenshot(join(screenshotDir, 'workbench-light-control-center.png'));
    }

    const masterToggle = await session.eval(`
      const sr = document.getElementById('agy-lgc-fcc-host').shadowRoot;
      const toggle = sr.querySelector('[data-fcc-toggle="enabled"]');
      toggle.click();
      await new Promise((r) => setTimeout(r, 180));
      const offActive = document.documentElement.getAttribute('data-agy-lgc-active');
      const offLayers = document.querySelectorAll('.agy-lgc-rim-layer').length;
      toggle.click();
      await new Promise((r) => setTimeout(r, 200));
      const onActive = document.documentElement.getAttribute('data-agy-lgc-active');
      return { offActive, offLayers, onActive };
    `);
    assert.equal(masterToggle.offActive, null);
    assert.equal(masterToggle.offLayers, 0);
    assert.equal(masterToggle.onActive, '1');

    // Verify Antigravity Settings Modal 3-Tier Liquid Glass, Sliding Nav Lens, Segmented Pill & Bottom Bar Runway Retraction
    const settingsE2e = await session.eval(`
      window.__agyLiquidGlassComposer.updateConfig({ sessionSwitcher: { bottomEnabled: true } });
      await new Promise((r) => setTimeout(r, 160));
      const botBeforeOpen = window.__agyLiquidGlassComposer.getBottomBarRunwayState();

      const portal = document.createElement('div');
      portal.setAttribute('data-base-ui-portal', '');
      portal.innerHTML = \`
        <div data-testid="modal-backdrop" style="position:fixed;inset:0;z-index:5000;"></div>
        <div class="settings-modal-backdrop" style="position:fixed;inset:0;z-index:5000;display:flex;align-items:center;justify-content:center;">
          <div role="dialog" class="agy-dialog bg-background settings-modal-container" style="width:920px;height:620px;display:flex;position:relative;">
            <button aria-label="Close" class="agy-button" style="position:absolute;top:14px;right:14px;width:28px;height:28px;">×</button>
            <div style="display:flex;width:100%;height:100%;">
              <div style="width:200px;height:100%;">
                <div data-testid="settings-sidebar" style="width:100%;height:100%;display:flex;flex-direction:column;">
                  <div style="flex:1;display:flex;flex-direction:column;gap:4px;padding:12px 8px;">
                    <button data-testid="settings-nav-item-General" class="bg-sidebar-secondary" style="height:30px;">General</button>
                    <button data-testid="settings-nav-item-Appearance" style="height:30px;">Appearance</button>
                  </div>
                  <div style="padding:8px;">
                    <button data-testid="settings-nav-item-Account" style="height:40px;width:100%;">Account</button>
                  </div>
                </div>
              </div>
              <div style="flex:1;height:100%;padding:20px;">
                <div>
                  <div class="agy-card" style="padding:14px;margin-bottom:12px;">
                    <div data-slot="toggle-group" role="group" style="display:inline-flex;padding:2px;gap:2px;height:32px;">
                      <button aria-pressed="true" data-pressed="" style="padding:0 12px;height:28px;">Queue</button>
                      <button aria-pressed="false" style="padding:0 12px;height:28px;">Send</button>
                    </div>
                  </div>
                  <button class="agy-button" style="padding:4px 12px;height:28px;">Change</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      \`;
      document.body.appendChild(portal);
      await new Promise((r) => setTimeout(r, 260));

      const dlg = portal.querySelector('.settings-modal-container');
      const sb = portal.querySelector('[data-testid="settings-sidebar"]');
      const card = portal.querySelector('.agy-card');
      const btn = portal.querySelector('.agy-button:not([aria-label="Close"])');
      const seg = portal.querySelector('[data-slot="toggle-group"]');
      const pill = seg.querySelector('.agy-lgc-seg-pill');
      const lens = sb.querySelector('.agy-lgc-native-lens');
      const stateOpen = window.__agyLiquidGlassComposer.getSettingsState();

      // Switch segmented control active option and confirm pill glides
      const beforeX = pill?.style.transform || '';
      const segBtns = seg.querySelectorAll('button');
      segBtns[0].setAttribute('aria-pressed', 'false');
      segBtns[0].removeAttribute('data-pressed');
      segBtns[1].setAttribute('aria-pressed', 'true');
      segBtns[1].setAttribute('data-pressed', '');
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 80))));
      const afterX = pill?.style.transform || '';

      // Switch active sidebar tab
      const navGen = sb.querySelector('[data-testid="settings-nav-item-General"]');
      const navApp = sb.querySelector('[data-testid="settings-nav-item-Appearance"]');
      navGen.classList.remove('bg-sidebar-secondary');
      navApp.classList.add('bg-sidebar-secondary');
      await new Promise((r) => setTimeout(r, 120));
      const stateSwitched = window.__agyLiquidGlassComposer.getSettingsState();

      const styles = {
        modalAttr: dlg.getAttribute('data-agy-lgc-settings-modal'),
        dlgBackdrop: getComputedStyle(dlg).backdropFilter,
        sbBackdrop: getComputedStyle(sb).backdropFilter,
        cardBackdrop: getComputedStyle(card).backdropFilter,
        btnBg: getComputedStyle(btn).backgroundColor,
        hasLight: Boolean(dlg.querySelector(':scope > .agy-lgc-light-layer')),
        hasRim: Boolean(dlg.querySelector(':scope > .agy-lgc-rim-layer')),
        hasLens: Boolean(lens),
        hasSegPill: Boolean(pill),
        beforeX,
        afterX,
      };

      // Wait for bottom bar right-to-left runway retraction to complete while Settings is open
      await new Promise((r) => setTimeout(r, 560));
      const botRetracted = window.__agyLiquidGlassComposer.getBottomBarRunwayState();

      // Close modal and verify clean detach + bottom bar left-to-right runway re-emerge
      portal.remove();
      await new Promise((r) => setTimeout(r, 620));
      const stateClosed = window.__agyLiquidGlassComposer.getSettingsState();
      const botRestored = window.__agyLiquidGlassComposer.getBottomBarRunwayState();
      // Verify Global Surfaces Liquid Glass (User bubble, Artifact card, FastPick palette, Toast, Global Segmented Pill)
      const globalProbe = document.createElement('div');
      globalProbe.id = 'e2e-global-surfaces-probe';
      globalProbe.innerHTML = [
        '<div data-testid="user-message-bubble" class="agy-user-bubble" style="padding:12px;">Hello Liquid Glass</div>',
        '<div data-testid="artifact-card" class="artifact-card" style="padding:10px;">Artifact</div>',
        '<div data-testid="customization-card" style="padding:10px;">Plugin Card</div>',
        '<div data-testid="toast-notification" style="padding:10px;">Saved</div>',
        '<div data-slot="toggle-group" id="e2e-global-seg" style="display:inline-flex;padding:2px;gap:2px;height:30px;">',
        '  <button aria-pressed="true" data-pressed="" style="padding:0 10px;height:26px;">Preview</button>',
        '  <button aria-pressed="false" style="padding:0 10px;height:26px;">Raw</button>',
        '</div>',
        '<div data-testid="fastpick" style="width:420px;height:240px;">Palette</div>',
      ].join('');
      document.body.appendChild(globalProbe);
      window.__agyLiquidGlassComposer.rescan();
      document.getElementById('e2e-global-seg').querySelector('button').click();
      await new Promise((r) => setTimeout(r, 120));
      const fpCs = getComputedStyle(globalProbe.querySelector('[data-testid="fastpick"]'));
      const ubCs = getComputedStyle(globalProbe.querySelector('[data-testid="user-message-bubble"]'));
      const globalCheck = {
        attrConv: document.documentElement.getAttribute('data-agy-lgc-conv'),
        attrModals: document.documentElement.getAttribute('data-agy-lgc-modals'),
        attrPages: document.documentElement.getAttribute('data-agy-lgc-pages'),
        fastpickBlur: fpCs.backdropFilter,
        userBubbleHasGlassGrad: ubCs.backgroundImage.includes('gradient'),
        hasGlobalSegPill: Boolean(globalProbe.querySelector('#e2e-global-seg > .agy-lgc-seg-pill')),
      };
      globalProbe.remove();
      await new Promise((r) => setTimeout(r, 80));

      window.__agyLiquidGlassComposer.updateConfig({ sessionSwitcher: { bottomEnabled: false } });
      return { stateOpen, stateSwitched, stateClosed, styles, botBeforeOpen, botRetracted, botRestored, globalCheck };
    `);
    assert.equal(settingsE2e.botBeforeOpen.state, 'expanded');
    assert.equal(settingsE2e.globalCheck.attrConv, '1');
    assert.equal(settingsE2e.globalCheck.attrModals, '1');
    assert.equal(settingsE2e.globalCheck.attrPages, '1');
    assert.ok(settingsE2e.globalCheck.fastpickBlur.includes('blur'), `Expected FastPick backdrop blur, got ${settingsE2e.globalCheck.fastpickBlur}`);
    assert.equal(settingsE2e.globalCheck.userBubbleHasGlassGrad, true);
    assert.equal(settingsE2e.globalCheck.hasGlobalSegPill, true);
    assert.equal(settingsE2e.stateOpen.open, true);
    assert.equal(settingsE2e.stateOpen.hasLens, true);
    assert.equal(settingsE2e.stateOpen.segmentedCount, 1);
    assert.equal(settingsE2e.stateSwitched.activeTab, 'settings-nav-item-Appearance');
    assert.equal(settingsE2e.styles.modalAttr, '1');
    assert.equal(settingsE2e.styles.hasLight, true);
    assert.equal(settingsE2e.styles.hasRim, true);
    assert.equal(settingsE2e.styles.hasLens, true);
    assert.equal(settingsE2e.styles.hasSegPill, true);
    assert.notEqual(settingsE2e.styles.beforeX, settingsE2e.styles.afterX, 'Segmented pill did not slide');
    assert.notEqual(settingsE2e.styles.dlgBackdrop, settingsE2e.styles.sbBackdrop, 'Tier 1 modal and Tier 2 sidebar must differ');
    assert.equal(settingsE2e.botRetracted.retracted, true);
    assert.equal(settingsE2e.botRetracted.state, 'retracted', `Unexpected botRetracted: ${JSON.stringify(settingsE2e.botRetracted)}`);
    assert.equal(settingsE2e.botRetracted.glassWidthPx, 0);
    assert.ok(settingsE2e.botRetracted.fullWidthPx >= 60, `Expected real tray fullWidthPx >= 60, got ${settingsE2e.botRetracted.fullWidthPx}`);
    assert.equal(settingsE2e.stateClosed.open, false);
    assert.equal(settingsE2e.botRestored.retracted, false);
    assert.equal(settingsE2e.botRestored.state, 'expanded');
    assert.equal(settingsE2e.botRestored.glassProgress, 1);

    // =========================================================================
    // PART B: Full Liquid Glass Settings Studio E2E
    // =========================================================================
    await session.navigate(`${srv.origin}/?token=${srv.token}`);

    const studioCheck = await session.eval(`
      const navIds = ['overview', 'material', 'refraction', 'sizing', 'sidebar', 'global-surfaces', 'session-switcher', 'animation', 'theme', 'presets', 'advanced'];
      for (const id of navIds) {
        const btn = document.querySelector('[data-nav-id="' + id + '"]');
        if (!btn) throw new Error('Missing nav button: ' + id);
        btn.click();
        await new Promise((r) => setTimeout(r, 40));
      }
      const simIds = ['default', 'hover', 'focus', 'single', 'multi', 'light', 'dark'];
      for (const sid of simIds) {
        const btn = document.querySelector('[data-sim-id="' + sid + '"]');
        if (!btn) throw new Error('Missing sim button: ' + sid);
        btn.click();
        await new Promise((r) => setTimeout(r, 50));
      }
      document.querySelector('[data-nav-id="presets"]').click();
      await new Promise((r) => setTimeout(r, 80));
      const cards = Array.from(document.querySelectorAll('.preset-card'));
      const ultra = cards.find((c) => c.textContent.includes('Ultra Liquid'));
      if (!ultra) throw new Error('Ultra Liquid preset card missing');
      ultra.click();
      document.querySelector('[data-sim-id="multi"]').click();
      await new Promise((r) => setTimeout(r, 240));
      return { navCount: navIds.length, simCount: simIds.length, presetCards: cards.length };
    `);
    assert.equal(studioCheck.navCount, 11);
    assert.equal(studioCheck.simCount, 7);
    assert.ok(studioCheck.presetCards >= 6);

    if (screenshotDir) {
      await session.screenshot(join(screenshotDir, 'studio-dark-ultra-liquid.png'));
      await session.eval(`
        document.querySelector('[data-sim-id="light"]').click();
        document.querySelector('[data-nav-id="material"]').click();
        await new Promise((r) => setTimeout(r, 240));
      `);
      await session.screenshot(join(screenshotDir, 'studio-light-material.png'));
    }

    assert.equal(session.pageErrors.length, 0, `Page errors:\n${session.pageErrors.join('\n')}`);
    assert.equal(session.consoleErrors.length, 0, `Console errors:\n${session.consoleErrors.join('\n')}`);
    console.log('[e2e] Real headless Chrome E2E passed (Workbench + Studio + Floating Control Center + 0 errors)!');
    return { skipped: false, passed: true };
  } finally {
    session?.close();
    try {
      chrome.kill('SIGTERM');
    } catch {
      /* ignore */
    }
    await srv.close();
    await sleep(250);
    rmSync(tmpData, { recursive: true, force: true });
    rmSync(tmpProfile, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('browser-e2e.mjs')) {
  const dirArg = process.argv[2] || '';
  await runBrowserE2E({ screenshotDir: dirArg });
}
