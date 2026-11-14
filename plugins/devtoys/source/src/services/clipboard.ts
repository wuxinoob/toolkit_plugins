/**
 * 剪贴板统一适配服务
 * 优先采用宿主 RPC 剪贴板通道 (ctx.clipboard)，回退至浏览器标准 Clipboard API 与 textarea
 */

let hostCtx: any = null;

export function initClipboard(ctx: any) {
  hostCtx = ctx;
  if (typeof window !== 'undefined') {
    (window as any).__TOOLKIT_CTX__ = ctx;
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (text === null || text === undefined) return false;

  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);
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
  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);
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

export const clipboardService = {
  init: initClipboard,
  copy: copyText,
  read: readText,
};
