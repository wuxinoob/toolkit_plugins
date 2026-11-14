/**
 * 宿主通知/Toast 适配服务
 */

let hostCtx: any = null;

export function initNotify(ctx: any) {
  hostCtx = ctx;
  if (typeof window !== 'undefined') {
    (window as any).__TOOLKIT_CTX__ = ctx;
  }
}

export function notify(
  message: string,
  type: 'success' | 'error' | 'info' | 'warning' = 'success'
): void {
  const ctx = hostCtx || (typeof window !== 'undefined' ? (window as any).__TOOLKIT_CTX__ : null);
  if (ctx?.ui?.notify) {
    try {
      ctx.ui.notify(message, type);
      return;
    } catch {
      // fallback
    }
  }

  if (ctx?.notify) {
    try {
      ctx.notify(message, type);
      return;
    } catch {
      // fallback
    }
  }

  // 控制台兜底
  if (type === 'error') {
    console.error(`[DevToys] ${message}`);
  } else if (type === 'warning') {
    console.warn(`[DevToys] ${message}`);
  } else {
    console.log(`[DevToys] ${message}`);
  }
}

export const notifyService = {
  init: initNotify,
  notify,
  success: (msg: string) => notify(msg, 'success'),
  error: (msg: string) => notify(msg, 'error'),
  info: (msg: string) => notify(msg, 'info'),
  warning: (msg: string) => notify(msg, 'warning'),
};
