// Atomic JSON Configuration & Custom Preset Store for agy-liquid-glass-input.
// Zero external dependencies; strictly atomic temp-file + rename persistence.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import {
  DEFAULT_CONFIG,
  PLUGIN_ID,
  PLUGIN_VERSION,
  SCHEMA_VERSION,
  SIDECAR_ID,
  deepClone,
  mergeConfigPatch,
  sanitizeConfig,
  sanitizeCustomPreset,
} from '../shared/schema.mjs';
import {
  BUILTIN_PRESETS,
  applyPresetToConfig,
  createCustomPresetFromConfig,
  getAllPresets,
} from '../shared/presets.mjs';

export function resolveDefaultDataDir() {
  if (process.env.AGY_LGC_DATA_DIR && process.env.AGY_LGC_DATA_DIR.trim()) {
    return resolve(process.env.AGY_LGC_DATA_DIR.trim());
  }
  if (process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR && process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR.trim()) {
    return resolve(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR.trim());
  }
  return join(homedir(), '.gemini', 'antigravity', 'sidecar_data', PLUGIN_ID, SIDECAR_ID, 'data');
}

export function writeAtomicJson(filePath, data) {
  const dir = dirname(filePath);
  mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  renameSync(tmp, filePath);
}

export class ConfigStore {
  constructor(dataDir = resolveDefaultDataDir()) {
    this.dataDir = resolve(dataDir);
    this.configPath = join(this.dataDir, 'config.json');
    this._config = this._load();
    this._listeners = new Set();
  }

  _load() {
    try {
      if (existsSync(this.configPath)) {
        const raw = readFileSync(this.configPath, 'utf8').replace(/^\uFEFF/, '');
        if (raw.trim()) {
          return sanitizeConfig(JSON.parse(raw));
        }
      }
    } catch {
      /* fall through to defaults */
    }
    return sanitizeConfig(DEFAULT_CONFIG);
  }

  _save() {
    writeAtomicJson(this.configPath, this._config);
    for (const fn of this._listeners) {
      try {
        fn(this.getConfig());
      } catch {
        /* ignore */
      }
    }
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  getConfig() {
    return deepClone(this._config);
  }

  updateConfig(patch) {
    this._config = mergeConfigPatch(this._config, patch);
    this._save();
    return this.getConfig();
  }

  replaceConfig(next) {
    this._config = sanitizeConfig(next);
    this._save();
    return this.getConfig();
  }

  resetDefaults() {
    const keepCustom = this._config.customPresets || [];
    this._config = sanitizeConfig({ ...DEFAULT_CONFIG, customPresets: keepCustom });
    this._save();
    return this.getConfig();
  }

  listPresets() {
    return getAllPresets(this._config);
  }

  applyPreset(presetId) {
    const next = applyPresetToConfig(this._config, presetId);
    if (!next) throw new Error(`Preset "${presetId}" not found`);
    this._config = next;
    this._save();
    return this.getConfig();
  }

  createCustomPreset({ name, description = '', settings = null } = {}) {
    const sourceCfg = settings ? mergeConfigPatch(this._config, settings) : this._config;
    const preset = createCustomPresetFromConfig(sourceCfg, { name, description });
    const list = [...(this._config.customPresets || []), preset];
    this._config = sanitizeConfig({ ...this._config, customPresets: list, activePresetId: preset.id });
    this._save();
    return { preset, config: this.getConfig() };
  }

  renameCustomPreset(id, newName, newDescription) {
    const targetId = String(id || '').trim();
    if (BUILTIN_PRESETS.some((p) => p.id === targetId)) {
      throw new Error('Cannot rename a built-in preset');
    }
    const cleanName = String(newName || '').trim().slice(0, 48);
    if (!cleanName) throw new Error('Preset name cannot be empty');

    let found = false;
    const nextList = (this._config.customPresets || []).map((p) => {
      if (p.id !== targetId) return p;
      found = true;
      return {
        ...p,
        name: cleanName,
        description: newDescription !== undefined ? String(newDescription).trim().slice(0, 140) : p.description,
        updatedAt: Date.now(),
      };
    });
    if (!found) throw new Error(`Custom preset "${targetId}" not found`);
    this._config = sanitizeConfig({ ...this._config, customPresets: nextList });
    this._save();
    return this.getConfig();
  }

  deleteCustomPreset(id) {
    const targetId = String(id || '').trim();
    if (BUILTIN_PRESETS.some((p) => p.id === targetId)) {
      throw new Error('Cannot delete a built-in preset');
    }
    const prev = this._config.customPresets || [];
    const nextList = prev.filter((p) => p.id !== targetId);
    if (nextList.length === prev.length) {
      throw new Error(`Custom preset "${targetId}" not found`);
    }
    const activePresetId =
      this._config.activePresetId === targetId ? 'apple-dark-glass' : this._config.activePresetId;
    this._config = sanitizeConfig({ ...this._config, customPresets: nextList, activePresetId });
    this._save();
    return this.getConfig();
  }

  exportBundle() {
    return {
      format: 'agy-liquid-glass-input-export',
      pluginVersion: PLUGIN_VERSION,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      config: this.getConfig(),
    };
  }

  importBundle(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid import JSON payload');
    }
    const incoming = payload.config && typeof payload.config === 'object' ? payload.config : payload;
    // Merge custom presets safely
    const mergedPresets = [...(this._config.customPresets || [])];
    if (Array.isArray(incoming.customPresets)) {
      for (const rawP of incoming.customPresets) {
        const clean = sanitizeCustomPreset(rawP);
        if (!clean) continue;
        const idx = mergedPresets.findIndex((x) => x.id === clean.id);
        if (idx >= 0) mergedPresets[idx] = clean;
        else mergedPresets.push(clean);
      }
    }
    this._config = sanitizeConfig({ ...incoming, customPresets: mergedPresets }, this._config);
    this._save();
    return this.getConfig();
  }
}
