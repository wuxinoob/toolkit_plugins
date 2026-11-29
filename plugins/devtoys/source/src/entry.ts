import { createApp, type App as VueApp } from 'vue';
import App from './App.vue';
import { clipboardService } from './services/clipboard';
import { notifyService } from './services/notify';
import { storageService } from './services/storage';
import { i18nService } from './services/i18n';
import { fsService } from './services/fs';

export const manifest = {
  id: 'devtoys',
  name: '前端常用小工具',
  nameKey: 'plugin.name',
  version: '1.1.0',
  api: 14,
  entry: 'main.js',
  description: '离线运行的高效前端与研发常用小工具：涵盖编码转换、JSON/YAML/SQL格式化、JWT/Cron解析、正则与文本Diff测试、URL参数拆解等纯前端瑞士军刀工具',
  contributes: {
    views: [
      {
        id: 'main',
        slot: 'tool',
        title: '前端常用小工具',
        titleKey: 'view.main.title',
        icon: 'lucide:puzzle',
      },
    ],
  },
  i18n: {
    defaultLocale: 'zh-CN',
    messages: {
      'zh-CN': {
        'plugin.name': '前端常用小工具',
        'view.main.title': '前端常用小工具',
      },
      'en-US': {
        'plugin.name': 'DevToys',
        'view.main.title': 'DevToys',
      },
    },
  },
  permissions: [
    'rpc:storage',
    'rpc:clipboard',
    'rpc:stream',
    'rpc:fs',
    'rpc:dialog',
    'rpc:i18n',
    'rpc:host',
  ],
};

let appInstance: VueApp | null = null;
let unsubDrop: (() => void) | null = null;

export async function activate(ctx: any) {
  clipboardService.init(ctx);
  notifyService.init(ctx);
  storageService.init(ctx);
  fsService.init(ctx);
  await i18nService.init(ctx);

  if (typeof ctx.onDrop === 'function') {
    unsubDrop = await ctx.onDrop((paths: string[]) => {
      if (!paths || paths.length === 0) return;
      clipboardService.notifyFileDropped(paths);
    });
  }

  ctx.registerView('main', (root: HTMLElement) => {
    if (appInstance) {
      try {
        appInstance.unmount();
      } catch (e) {
        console.warn('[DevToys] unmount error:', e);
      }
      appInstance = null;
    }

    root.innerHTML = '';
    appInstance = createApp(App, { ctx });
    appInstance.mount(root);
  });
}

export function deactivate() {
  clipboardService.dispose();
  notifyService.dispose();
  storageService.dispose();
  fsService.dispose();
  i18nService.dispose();
  try {
    unsubDrop?.();
  } catch (_) {}
  unsubDrop = null;

  if (appInstance) {
    try {
      appInstance.unmount();
    } catch (e) {
      console.warn('[DevToys] deactivate unmount error:', e);
    }
    appInstance = null;
  }
}

export default {
  manifest,
  activate,
  deactivate,
};
