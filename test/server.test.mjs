// Integration tests for Sidecar HTTP server, atomic config persistence,
// preset CRUD, export/import, auth token guard, and Host DNS rebinding protection.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { createLiquidGlassServer } from '../sidecars/liquid_glass_studio/main.mjs';
import { ConfigStore } from '../src/server/store.mjs';

test('Sidecar server API, auth guards, persistence, and preset CRUD', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'agy-lgc-test-'));
  const srv = await createLiquidGlassServer({
    dataDir: tmpDir,
    listen: false,
    token: 'test-secret-token',
    writeServerInfo: false,
  });

  try {
    // 1. Studio HTML & Workbench HTML & Runtime JS served cleanly
    const studioRes = await srv.inject({ url: '/' });
    assert.equal(studioRes.statusCode, 200);
    assert.ok(studioRes.text.includes('__LGC_SIDECAR_BOOT__'));
    assert.ok(studioRes.text.includes('Liquid Glass UI'));

    // 1b. Strict loopback CORS allows 127.0.0.1 and blocks untrusted internet origins
    const okCorsRes = await srv.inject({
      url: '/api/status',
      headers: { origin: 'https://127.0.0.1:17453' },
    });
    assert.equal(okCorsRes.headers['access-control-allow-origin'], 'https://127.0.0.1:17453');
    const badCorsRes = await srv.inject({
      url: '/api/status',
      headers: { origin: 'https://evil.example.com' },
    });
    assert.equal(badCorsRes.headers['access-control-allow-origin'], undefined);

    const wbRes = await srv.inject({ url: '/workbench' });
    assert.equal(wbRes.statusCode, 200);
    assert.ok(wbRes.text.includes('data-testid="agent-input-box"') || wbRes.text.includes('agent-input-box'));

    const runtimeRes = await srv.inject({ url: '/dist/host-runtime.js' });
    assert.equal(runtimeRes.statusCode, 200);
    assert.ok(runtimeRes.text.includes('__agyLiquidGlassBoot'));

    // 2. DNS Rebinding Host Guard rejects non-loopback hosts
    const rebindRes = await srv.inject({
      url: '/api/status',
      headers: { host: 'evil.example.com:8080' },
    });
    assert.equal(rebindRes.statusCode, 403);

    // 3. Mutation without token returns 401
    const unauthRes = await srv.inject({
      method: 'POST',
      url: '/api/config',
      body: { material: { blur: 42 } },
    });
    assert.equal(unauthRes.statusCode, 401);

    const authHeaders = { 'x-sidecar-token': 'test-secret-token' };

    // 4. Update config & verify persistence across fresh ConfigStore instance
    const patchRes = await srv.inject({
      method: 'POST',
      url: '/api/config',
      headers: authHeaders,
      body: {
        material: { blur: 38, opacity: 28 },
        sizing: { maxWidth: 840, minHeight: 62 },
        controlCenter: { x: 420, y: 260 },
      },
    });
    assert.equal(patchRes.statusCode, 200);
    assert.equal(patchRes.json().config.material.blur, 38);
    assert.equal(patchRes.json().config.controlCenter.x, 420);

    const reloadedStore = new ConfigStore(tmpDir);
    assert.equal(reloadedStore.getConfig().material.blur, 38);
    assert.equal(reloadedStore.getConfig().sizing.maxWidth, 840);
    assert.equal(reloadedStore.getConfig().controlCenter.y, 260);

    // 5. Apply built-in preset
    const presetRes = await srv.inject({
      method: 'POST',
      url: '/api/presets/apply',
      headers: authHeaders,
      body: { presetId: 'ultra-liquid' },
    });
    assert.equal(presetRes.statusCode, 200);
    assert.equal(presetRes.json().config.activePresetId, 'ultra-liquid');
    assert.equal(presetRes.json().config.material.refractionStrength, 92);

    // 6. Create, rename, and delete custom preset
    const createRes = await srv.inject({
      method: 'POST',
      url: '/api/presets/custom',
      headers: authHeaders,
      body: { name: 'Nordic Ice', description: 'Crisp winter glass' },
    });
    assert.equal(createRes.statusCode, 201);
    const createdId = createRes.json().preset.id;
    assert.ok(createdId);

    const renameRes = await srv.inject({
      method: 'PATCH',
      url: `/api/presets/custom/${encodeURIComponent(createdId)}`,
      headers: authHeaders,
      body: { name: 'Arctic Crystal' },
    });
    assert.equal(renameRes.statusCode, 200);
    assert.ok(renameRes.json().config.customPresets.some((p) => p.name === 'Arctic Crystal'));

    // 7. Export & Import roundtrip
    const expRes = await srv.inject({ url: '/api/export' });
    assert.equal(expRes.statusCode, 200);
    const exported = expRes.json();
    assert.equal(exported.format, 'agy-liquid-glass-input-export');

    const delRes = await srv.inject({
      method: 'DELETE',
      url: `/api/presets/custom/${encodeURIComponent(createdId)}`,
      headers: authHeaders,
    });
    assert.equal(delRes.statusCode, 200);
    assert.equal(delRes.json().config.customPresets.length, 0);

    const impRes = await srv.inject({
      method: 'POST',
      url: '/api/import',
      headers: authHeaders,
      body: exported,
    });
    assert.equal(impRes.statusCode, 200);
    assert.ok(impRes.json().config.customPresets.some((p) => p.name === 'Arctic Crystal'));

    // 8. Reset defaults preserves custom presets while restoring material
    const resetRes = await srv.inject({
      method: 'POST',
      url: '/api/config/reset',
      headers: authHeaders,
      body: {},
    });
    assert.equal(resetRes.statusCode, 200);
    assert.equal(resetRes.json().config.material.blur, 28);
    assert.equal(resetRes.json().config.customPresets.length, 1);
  } finally {
    await srv.close();
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
