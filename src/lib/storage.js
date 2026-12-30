const PREFIX = 'creamstock_';
const VERSION_KEY = PREFIX + 'version';
const MODE_KEY = PREFIX + 'mode';
const CURRENT_VERSION = 5; // bumped for connected factory context & cross-module links

// On load: if version mismatch, wipe collections (keeps mode choice intact)
(() => {
  const stored = localStorage.getItem(VERSION_KEY);
  if (stored !== String(CURRENT_VERSION)) {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX) && k !== MODE_KEY)
      .forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(VERSION_KEY, String(CURRENT_VERSION));
  }
})();

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  },
  remove(key) {
    localStorage.removeItem(PREFIX + key);
  },
};

// ─── Data mode ────────────────────────────────────────
export const getMode = () => localStorage.getItem(MODE_KEY) || 'demo';

export const setMode = (mode) => {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX) && k !== VERSION_KEY && k !== MODE_KEY)
    .forEach((k) => localStorage.removeItem(k));
  localStorage.setItem(MODE_KEY, mode);
};

export const clearAllData = () => {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(PREFIX) && k !== VERSION_KEY && k !== MODE_KEY)
    .forEach((k) => localStorage.removeItem(k));
};

// ─── Safe merge for updates ───────────────────────────
const BLOCKED_KEYS = ['__proto__', 'constructor', 'prototype'];
const safeMerge = (obj) => {
  const out = {};
  Object.keys(obj || {}).forEach((k) => {
    if (BLOCKED_KEYS.includes(k) || k === 'id') return;
    out[k] = obj[k];
  });
  return out;
};

// ─── Collections ──────────────────────────────────────
export const collection = {
  get(name, seed = []) {
    const existing = storage.get(name, null);
    if (existing !== null) {
      if (!Array.isArray(seed) && typeof seed === 'object' && seed !== null) {
        return { ...seed, ...existing };
      }
      return existing;
    }
    const initial = getMode() === 'live' && Array.isArray(seed) ? [] : seed;
    storage.set(name, initial);
    return initial;
  },
  set(name, data) {
    storage.set(name, data);
  },
  add(name, item) {
    const list = this.get(name, []);
    const next = [{ ...safeMerge(item), id: Date.now() }, ...list];
    this.set(name, next);
    return next;
  },
  update(name, id, patch) {
    const list = this.get(name, []);
    const safe = safeMerge(patch);
    const next = list.map((x) => (x.id === id ? { ...x, ...safe } : x));
    this.set(name, next);
    return next;
  },
  remove(name, id) {
    const list = this.get(name, []);
    const next = list.filter((x) => x.id !== id);
    this.set(name, next);
    return next;
  },
};
