// Cross-platform non-invasive shortcut & launch flag helper for agy-liquid-glass-input.
// Never touches app.asar or ~/.gemini/config/config.json; only inspects/updates user-space
// launch shortcuts (.lnk on Windows, .desktop on Linux) so Antigravity exposes local CDP port.

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_DEBUG_PORT } from '../src/shared/schema.mjs';

function findWindowsShortcutDirs() {
  const home = homedir();
  const appData = process.env.APPDATA || join(home, 'AppData', 'Roaming');
  return [
    join(home, 'Desktop'),
    join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Antigravity'),
    join(appData, 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar'),
  ].filter((d) => existsSync(d));
}

function findWindowsAntigravityShortcuts() {
  const seen = new Set();
  const lnkPaths = [];
  for (const dir of findWindowsShortcutDirs()) {
    try {
      for (const name of readdirSync(dir)) {
        if (!/antigravity/i.test(name) || !/\.lnk$/i.test(name)) continue;
        const full = join(dir, name);
        const key = full.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          lnkPaths.push(full);
        }
      }
    } catch {
      /* ignore unreadable dir */
    }
  }
  return lnkPaths;
}

export function enableAutostart({ port = DEFAULT_DEBUG_PORT } = {}) {
  const safePort = Number.isInteger(Number(port)) ? Number(port) : DEFAULT_DEBUG_PORT;
  const flag = `--remote-debugging-port=${safePort}`;

  if (process.platform === 'win32') {
    const lnkPaths = findWindowsAntigravityShortcuts();
    if (lnkPaths.length === 0) {
      return {
        ok: true,
        platform: 'win32',
        flag,
        updated: [],
        alreadyConfigured: [],
        errors: [],
        note: `No user Antigravity shortcut (.lnk) found on Desktop, Start Menu, or Taskbar. Launch Antigravity with ${flag}.`,
      };
    }

    const updated = [];
    const alreadyConfigured = [];
    const errors = [];
    for (const lnk of lnkPaths) {
      try {
        const psScript = [
          '$ws = New-Object -ComObject WScript.Shell',
          `$sc = $ws.CreateShortcut('${lnk.replace(/'/g, "''")}')`,
          '$curArgs = [string]$sc.Arguments',
          "if ($curArgs -match '--remote-debugging-port=') { Write-Output 'ALREADY' } else {",
          `  $sc.Arguments = ($curArgs + ' ${flag}').Trim()`,
          '  $sc.Save()',
          "  Write-Output 'UPDATED'",
          '}',
        ].join('; ');
        const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
          encoding: 'utf8',
          windowsHide: true,
          timeout: 8000,
        }).trim();
        if (out.includes('UPDATED')) updated.push(lnk);
        else alreadyConfigured.push(lnk);
      } catch (err) {
        errors.push({ path: lnk, error: err?.message || String(err) });
      }
    }
    return { ok: true, platform: 'win32', flag, updated, alreadyConfigured, errors };
  }

  if (process.platform === 'linux') {
    const userApps = join(homedir(), '.local', 'share', 'applications');
    const userDesktop = join(userApps, 'antigravity.desktop');
    const sysDesktop = '/usr/share/applications/antigravity.desktop';
    if (!existsSync(userDesktop) && existsSync(sysDesktop)) {
      mkdirSync(userApps, { recursive: true });
      copyFileSync(sysDesktop, userDesktop);
    }
    if (existsSync(userDesktop)) {
      const raw = readFileSync(userDesktop, 'utf8');
      if (raw.includes('--remote-debugging-port=')) {
        return { ok: true, platform: 'linux', flag, updated: [], alreadyConfigured: [userDesktop], errors: [] };
      }
      const next = raw.replace(/^(Exec=.*)$/gm, (line) => {
        if (line.includes('--remote-debugging-port=')) return line;
        // Insert before trailing desktop field codes (%U, %u, %F, %f) so file/URL passing remains intact
        if (/\s+%[uUfF]\b/.test(line)) {
          return line.replace(/(\s+%[uUfF]\b)/, ` ${flag}$1`);
        }
        return `${line} ${flag}`;
      });
      writeFileSync(userDesktop, next, 'utf8');
      return { ok: true, platform: 'linux', flag, updated: [userDesktop], alreadyConfigured: [], errors: [] };
    }
    return {
      ok: true,
      platform: 'linux',
      flag,
      updated: [],
      alreadyConfigured: [],
      errors: [],
      note: `Launch Antigravity with: antigravity ${flag}`,
    };
  }

  // macOS: provide clean launcher command note (zero SIP / app-bundle tampering)
  return {
    ok: true,
    platform: process.platform,
    flag,
    updated: [],
    alreadyConfigured: [],
    errors: [],
    note: `On macOS, launch Antigravity once with: open -a "Antigravity" --args ${flag}`,
  };
}

export function disableAutostart() {
  if (process.platform === 'win32') {
    const lnkPaths = findWindowsAntigravityShortcuts();
    const restored = [];
    const errors = [];
    for (const lnk of lnkPaths) {
      try {
        const psScript = [
          '$ws = New-Object -ComObject WScript.Shell',
          `$sc = $ws.CreateShortcut('${lnk.replace(/'/g, "''")}')`,
          '$curArgs = [string]$sc.Arguments',
          "if ($curArgs -match '--remote-debugging-port=\\d+') {",
          "  $sc.Arguments = (($curArgs -replace '--remote-debugging-port=\\d+', '') -replace '\\s+', ' ').Trim()",
          '  $sc.Save()',
          "  Write-Output 'RESTORED'",
          '}',
        ].join('; ');
        const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
          encoding: 'utf8',
          windowsHide: true,
          timeout: 8000,
        }).trim();
        if (out.includes('RESTORED')) restored.push(lnk);
      } catch (err) {
        errors.push({ path: lnk, error: err?.message || String(err) });
      }
    }
    return { ok: true, platform: 'win32', restored, errors };
  }

  if (process.platform === 'linux') {
    const userDesktop = join(homedir(), '.local', 'share', 'applications', 'antigravity.desktop');
    if (existsSync(userDesktop)) {
      const raw = readFileSync(userDesktop, 'utf8');
      const next = raw.replace(/\s*--remote-debugging-port=\d+/g, '');
      if (next !== raw) {
        writeFileSync(userDesktop, next, 'utf8');
        return { ok: true, platform: 'linux', restored: [userDesktop] };
      }
    }
  }

  return { ok: true, platform: process.platform, restored: [] };
}
