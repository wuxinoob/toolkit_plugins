import { createApp, type App as VueApp } from 'vue';
import App from './App.vue';
import { clipboardService } from './services/clipboard';
import { notifyService } from './services/notify';
import { storageService } from './services/storage';

export const manifest = {
  id: 'devtoys',
  name: '前端常用小工具',
  version: '1.0.1',
  api: 10,
  description: '离线运行的高效前端与研发常用小工具：涵盖编码转换、JSON/YAML/SQL格式化、JWT/Cron解析、正则与文本Diff测试、URL参数拆解等纯前端瑞士军刀工具',
  contributes: {
    views: [
      {
        id: 'main',
        slot: 'tool',
        title: '前端常用小工具',
        icon: 'lucide:puzzle'
      }
    ]
  },
  permissions: [
    'rpc:storage',
    'rpc:clipboard'
  ]
};

let appInstance: VueApp | null = null;

export async function activate(ctx: any) {
  // 初始化宿主注入能力
  clipboardService.init(ctx);
  notifyService.init(ctx);
  storageService.init(ctx);

  // 注册二级工具菜单主视图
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
  deactivate
};
