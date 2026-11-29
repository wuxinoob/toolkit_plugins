import { ref, onMounted, onActivated, watch } from 'vue';

/**
 * 剪贴板统一适配服务 (HOST_API 14)
 * 集成 ctx.clipboard.read/write/formats/readImage/watchFormats，以及工具间导航与智能嗅探载荷传递。
 */

let hostCtx: any = null;
let watchHandle: any = null;

export interface ClipboardFormatsSnapshot {
  revision: number;
  text: boolean;
  image: boolean;
}

export interface PendingToolPayload {
  toolId: string;
  kind: 'text' | 'image-clipboard' | 'file-drop';
  text?: string;
  imageRevision?: number;
  paths?: string[];
  subTab?: string;
}

const pendingPayloadMap = new Map<string, PendingToolPayload>();
export const payloadTick = ref(0);
export const lastDroppedPaths = ref<string[]>([]);
export const dropTick = ref(0);

export function initClipboard(ctx: any) {
  hostCtx = ctx ?? null;
}

export function disposeClipboard() {
  stopWatch();
  hostCtx = null;
}

function getCtx() {
  return hostCtx;
}

export function setPendingPayload(payload: PendingToolPayload) {
  pendingPayloadMap.set(payload.toolId, payload);
  payloadTick.value++;
}

export function consumePendingPayload(toolId: string): PendingToolPayload | null {
  const hit = pendingPayloadMap.get(toolId) || null;
  if (hit) pendingPayloadMap.delete(toolId);
  return hit;
}

export function notifyFileDropped(paths: string[]) {
  lastDroppedPaths.value = [...paths];
  dropTick.value++;
}

export function usePendingPayload(toolId: string, onPayload: (p: PendingToolPayload) => void | Promise<void>) {
  const flush = () => {
    const p = consumePendingPayload(toolId);
    if (p) void onPayload(p);
  };
  onMounted(flush);
  onActivated(flush);
  watch(payloadTick, flush);
}

export async function copyText(text: string): Promise<boolean> {
  if (text === null || text === undefined) return false;

  const ctx = getCtx();
  if (ctx?.clipboard?.write) {
    try {
      await ctx.clipboard.write(text);
      return true;
    } catch (e) {
      console.warn('[DevToys] ctx.clipboard.write failed, fallback to web:', e);
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      console.warn('[DevToys] navigator.clipboard.writeText failed:', e);
    }
  }

  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    } catch {
      return false;
    }
  }

  return false;
}

export async function readText(): Promise<string | null> {
  const ctx = getCtx();
  if (ctx?.clipboard?.read) {
    try {
      const res = await ctx.clipboard.read();
      return res?.text ?? (typeof res === 'string' ? res : null);
    } catch (e) {
      console.warn('[DevToys] ctx.clipboard.read failed, fallback to web:', e);
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
    try {
      return await navigator.clipboard.readText();
    } catch (e) {
      console.warn('[DevToys] navigator.clipboard.readText failed:', e);
    }
  }

  return null;
}

export async function getFormats(): Promise<ClipboardFormatsSnapshot | null> {
  const ctx = getCtx();
  if (!ctx?.clipboard?.formats) return null;
  try {
    const res = await ctx.clipboard.formats();
    if (!res) return null;
    return {
      revision: Number(res.revision ?? 0),
      text: !!res.text,
      image: !!res.image,
    };
  } catch {
    return null;
  }
}

export async function readClipboardImage(revision?: number): Promise<Uint8Array | null> {
  const ctx = getCtx();
  if (!ctx?.clipboard?.readImage) return null;
  const params = revision != null ? { revision } : {};
  const raw = await ctx.clipboard.readImage(params);
  if (!raw) return null;
  return raw instanceof ArrayBuffer
    ? new Uint8Array(raw)
    : new Uint8Array(raw.buffer ?? raw, raw.byteOffset ?? 0, raw.byteLength);
}

export function canReadClipboardImage(): boolean {
  return typeof getCtx()?.clipboard?.readImage === 'function';
}

export async function startWatchFormats(
  onFormats: (snap: ClipboardFormatsSnapshot) => void,
): Promise<boolean> {
  stopWatch();
  const ctx = getCtx();
  if (!ctx?.clipboard?.watchFormats) return false;
  try {
    watchHandle = await ctx.clipboard.watchFormats('devtoys-cb-formats', {
      params: { intervalMs: 650 },
      onFrame: (env: any) => {
        try {
          const p = env?.p ?? env;
          if (!p || typeof p.revision !== 'number') return;
          onFormats({
            revision: p.revision,
            text: !!p.text,
            image: !!p.image,
          });
        } catch (_) {}
      },
      onEnd: () => {
        watchHandle = null;
      },
    });
    return true;
  } catch {
    watchHandle = null;
    return false;
  }
}

export function stopWatch() {
  const h = watchHandle;
  watchHandle = null;
  if (h?.close) {
    h.close().catch(() => {});
  }
  const ctx = getCtx();
  ctx?.closeStream?.('devtoys-cb-formats')?.catch?.(() => {});
}

export const clipboardService = {
  init: initClipboard,
  dispose: disposeClipboard,
  copy: copyText,
  read: readText,
  readText,
  formats: getFormats,
  readImage: readClipboardImage,
  canReadImage: canReadClipboardImage,
  startWatchFormats,
  stopWatch,
  setPendingPayload,
  consumePendingPayload,
  notifyFileDropped,
  payloadTick,
  dropTick,
  lastDroppedPaths,
};
