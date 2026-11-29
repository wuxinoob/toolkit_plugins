/**
 * 宿主通知/Toast 适配服务
 */

let hostCtx: any = null;

export function initNotify(ctx: any) {
  hostCtx = ctx ?? null;
}

export function disposeNotify() {
  hostCtx = null;
}

export function notify(
  message: string,
  type: 'success' | 'error' | 'info' | 'warning' = 'success'
): void {
  const ctx = hostCtx;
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
  dispose: disposeNotify,
  notify,
  success: (msg: string) => notify(msg, 'success'),
  error: (msg: string) => notify(msg, 'error'),
  info: (msg: string) => notify(msg, 'info'),
  warning: (msg: string) => notify(msg, 'warning'),
};
