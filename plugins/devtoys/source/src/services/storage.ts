/**
 * 持久化存储服务 (桥接 ctx.storage 与 localStorage)
 */

const STORAGE_PREFIX = 'devtoys_';
let hostCtx: any = null;

export function initStorage(ctx: any) {
  hostCtx = ctx;
  if (typeof window !== 'undefined') {
    (window as any).__TOOLKIT_CTX__ = ctx;
  }
}

export async function getItem<T>(key: string, defaultValue: T): Promise<T> {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);

  if (ctx?.storage?.get) {
    try {
      const val = await ctx.storage.get(fullKey);
      if (val !== null && val !== undefined) {
        return val as T;
      }
    } catch (e) {
      console.warn(`[DevToys] ctx.storage.get('${fullKey}') failed:`, e);
    }
  }

  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw !== null) {
        return JSON.parse(raw) as T;
      }
    } catch {
      // ignore
    }
  }

  return defaultValue;
}

export async function setItem<T>(key: string, value: T): Promise<void> {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      // ignore
    }
  }

  if (ctx?.storage?.set) {
    try {
      await ctx.storage.set(fullKey, value);
    } catch (e) {
      console.warn(`[DevToys] ctx.storage.set('${fullKey}') failed:`, e);
    }
  }
}

export async function removeItem(key: string): Promise<void> {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);

  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(fullKey);
    } catch {
      // ignore
    }
  }

  if (ctx?.storage?.remove) {
    try {
      await ctx.storage.remove(fullKey);
    } catch (e) {
      console.warn(`[DevToys] ctx.storage.remove('${fullKey}') failed:`, e);
    }
  }
}

export const storageService = {
  init: initStorage,
  get: async <T>(key: string, defaultValue?: T): Promise<T | null> => {
    return getItem(key, defaultValue ?? null as any);
  },
  set: setItem,
  remove: removeItem,
};
