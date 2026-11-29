<script setup lang="ts">
import { ref, reactive, computed, shallowReactive, onMounted, onBeforeUnmount, watch } from 'vue';
import type { DevtoysState, ToolCategory, ToolMeta } from './types';
import { TOOLS, getToolName, getToolDesc } from './registry';
import { storageService } from './services/storage';
import { notifyService } from './services/notify';
import { clipboardService } from './services/clipboard';
import { i18nService, pickText } from './services/i18n';
import { detectClipboardContent, detectClipboardImage, type DetectionResult, type DetectionAction } from './services/smartDetector';
import Sidebar from './components/Sidebar.vue';
import ToolHeader from './components/ToolHeader.vue';
import { Sparkles, X, ArrowRight } from '@lucide/vue';
import type { Component } from 'vue';

const props = defineProps<{
  ctx?: any;
}>();

const appRoot = ref<HTMLElement | null>(null);
const locale = i18nService.locale;

// 持久化状态
const state = reactive<DevtoysState>({
  activeToolId: 'json-yaml',
  favorites: ['json-yaml', 'timestamp', 'base64-encoder', 'json-formatter', 'uuid-generator'],
  recents: [],
  selectedCategory: 'all'
});

// 剪贴板实时格式感知状态 (watchFormats + focus 兼容)
const smartDetectionEnabled = ref(true);
const activeDetection = ref<DetectionResult | null>(null);
const detectedClipboardText = ref('');
const detectedImageRevision = ref<number | undefined>(undefined);
let lastCheckedText = '';
let lastCheckedImgRev = -1;

async function checkClipboardSmartDetection(force = false, knownFormats?: { revision: number; text: boolean; image: boolean } | null) {
  if (!smartDetectionEnabled.value && !force) return;

  // 严格校验当前小工具页面是否被选中并在视口中显示
  if (!appRoot.value || !appRoot.value.isConnected || appRoot.value.offsetParent === null) {
    return;
  }

  try {
    const fmts = knownFormats || (await clipboardService.formats());
    if (fmts && fmts.image && !fmts.text && (force || fmts.revision !== lastCheckedImgRev)) {
      lastCheckedImgRev = fmts.revision;
      detectedImageRevision.value = fmts.revision;
      detectedClipboardText.value = '';
      activeDetection.value = detectClipboardImage(fmts.revision, locale.value);
      return;
    }

    const text = await clipboardService.readText();
    if (!text) {
      if (fmts && fmts.image && (force || fmts.revision !== lastCheckedImgRev)) {
        lastCheckedImgRev = fmts.revision;
        detectedImageRevision.value = fmts.revision;
        detectedClipboardText.value = '';
        activeDetection.value = detectClipboardImage(fmts.revision, locale.value);
        return;
      }
      if (force) {
        notifyService.info(pickText('未在剪贴板中检测到支持的格式或图片', 'No supported format or image detected in clipboard'));
      }
      return;
    }

    if (!force && text === lastCheckedText) return;
    lastCheckedText = text;
    detectedImageRevision.value = undefined;

    const res = detectClipboardContent(text, locale.value);
    if (res) {
      activeDetection.value = res;
      detectedClipboardText.value = text;
    } else if (force) {
      notifyService.info(pickText('未在剪贴板中检测到特定的格式（支持 JSON / JWT / URL / 时间戳 / Base64 / Cron）', 'No supported text pattern detected in clipboard'));
    }
  } catch {
    // ignore transient clipboard lock
  }
}

function onWindowFocus() {
  setTimeout(() => {
    checkClipboardSmartDetection(false);
  }, 150);
}

async function handleSmartAction(action: DetectionAction) {
  const isImage = activeDetection.value?.type === 'image';
  const imgRev = detectedImageRevision.value ?? activeDetection.value?.imageRevision;
  const text = detectedClipboardText.value;
  activeDetection.value = null;

  clipboardService.setPendingPayload(
    isImage
      ? { toolId: action.toolId, kind: 'image-clipboard', imageRevision: imgRev, subTab: action.subTab || 'scan' }
      : { toolId: action.toolId, kind: 'text', text, subTab: action.subTab },
  );
  await selectTool(action.toolId);
  notifyService.success(pickText('已发送至对应工具处理', 'Sent clipboard payload to tool'));
}

async function handleToolNavigate(toolId: string, initialValue?: string) {
  if (!toolId) return;
  if (typeof initialValue === 'string') {
    clipboardService.setPendingPayload({ toolId, kind: 'text', text: initialValue });
  }
  await selectTool(toolId);
}

watch(clipboardService.dropTick, async () => {
  const paths = clipboardService.lastDroppedPaths.value;
  if (!paths || paths.length === 0) return;
  const first = paths[0];
  const ext = (first.split('.').pop() || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'].includes(ext)) {
    clipboardService.setPendingPayload({ toolId: 'qr-code', kind: 'file-drop', paths, subTab: 'scan' });
    await selectTool('qr-code');
    notifyService.info(pickText('已切换到二维码识别工具，点击“打开图片文件”选择该文件即可离线解码', 'Switched to QR Reader; click Open File to decode locally'));
  } else {
    clipboardService.setPendingPayload({ toolId: 'hash-generator', kind: 'file-drop', paths });
    await selectTool('hash-generator');
    notifyService.info(pickText('已切换至 Hash 生成器，可使用“计算本地文件 SHA-256”校验该文件', 'Switched to Hash Generator — use File SHA-256 to checksum this file'));
  }
});

function dismissDetection() {
  activeDetection.value = null;
}

function toggleAutoDetection() {
  smartDetectionEnabled.value = !smartDetectionEnabled.value;
  notifyService.info(smartDetectionEnabled.value
    ? pickText('已开启剪贴板智能感知', 'Smart clipboard watch enabled')
    : pickText('已关闭剪贴板自动感知弹窗', 'Smart clipboard popup disabled'));
  try {
    storageService.set('smart_detect_enabled', smartDetectionEnabled.value);
  } catch (_) {}
}

const currentTool = computed<ToolMeta>(() => {
  return TOOLS.find(t => t.id === state.activeToolId) || TOOLS[0];
});

const isCurrentFavorite = computed(() => {
  return state.favorites.includes(state.activeToolId);
});

// 组件级惰性加载缓存池
const componentMap = shallowReactive<Record<string, Component>>({});
const isLoading = ref(false);
const loadError = ref<string | null>(null);

async function loadToolComponent(id: string) {
  if (componentMap[id]) return;

  const target = TOOLS.find(t => t.id === id);
  if (!target) return;

  isLoading.value = true;
  loadError.value = null;
  try {
    const mod = await target.loader();
    componentMap[id] = mod.default;
  } catch (err: any) {
    console.error(`[DevToys] 加载工具组件 ${id} 失败:`, err);
    loadError.value = `装载工具失败: ${err?.message || String(err)}`;
  } finally {
    isLoading.value = false;
  }
}

async function selectTool(id: string) {
  state.activeToolId = id;
  // 更新最近使用
  const idx = state.recents.indexOf(id);
  if (idx !== -1) {
    state.recents.splice(idx, 1);
  }
  state.recents.unshift(id);
  if (state.recents.length > 8) {
    state.recents.pop();
  }

  await loadToolComponent(id);
}

function toggleFavorite(id: string) {
  const index = state.favorites.indexOf(id);
  if (index === -1) {
    state.favorites.push(id);
    notifyService.info('已添加到收藏');
  } else {
    state.favorites.splice(index, 1);
    notifyService.info('已从收藏移除');
  }
}

// 状态持久化
let saveTimer: any = null;
function persistState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await storageService.set('state', {
        activeToolId: state.activeToolId,
        favorites: state.favorites,
        recents: state.recents,
        selectedCategory: state.selectedCategory
      });
    } catch (e) {
      console.warn('[DevToys] 保存持久化状态失败:', e);
    }
  }, 400);
}

watch(
  () => [state.activeToolId, state.favorites.length, state.selectedCategory],
  () => {
    persistState();
  }
);

onMounted(async () => {
  // 从存储恢复历史偏好
  try {
    const saved = await storageService.get<Partial<DevtoysState>>('state');
    if (saved) {
      if (saved.activeToolId && TOOLS.some(t => t.id === saved.activeToolId)) {
        state.activeToolId = saved.activeToolId;
      }
      if (Array.isArray(saved.favorites)) {
        state.favorites = saved.favorites.filter(id => TOOLS.some(t => t.id === id));
      }
      if (Array.isArray(saved.recents)) {
        state.recents = saved.recents.filter(id => TOOLS.some(t => t.id === id));
      }
      if (saved.selectedCategory) {
        state.selectedCategory = saved.selectedCategory;
      }
    }
  } catch (err) {
    console.warn('[DevToys] 加载本地配置失败，使用默认值:', err);
  }

  // 恢复剪贴板感知开关
  try {
    const detectSaved = await storageService.get<boolean>('smart_detect_enabled');
    if (typeof detectSaved === 'boolean') {
      smartDetectionEnabled.value = detectSaved;
    }
  } catch (_) {}

  // 监听窗口焦点事件 & 启动剪贴板格式实时流监听
  window.addEventListener('focus', onWindowFocus);
  void clipboardService.startWatchFormats((snap) => {
    checkClipboardSmartDetection(false, snap);
  });

  // 初始加载当前工具组件
  await loadToolComponent(state.activeToolId);

  // 延迟检查一次剪贴板
  setTimeout(() => {
    checkClipboardSmartDetection(false);
  }, 400);
});

onBeforeUnmount(() => {
  window.removeEventListener('focus', onWindowFocus);
  clipboardService.stopWatch();
});
</script>

<template>
  <div ref="appRoot" class="devtoys-app">
    <!-- 智能感知悬浮卡片 -->
    <Transition name="slide-fade">
      <div v-if="activeDetection" class="smart-detection-toast">
        <div class="toast-indicator">
          <Sparkles :size="16" class="sparkle-icon" />
        </div>
        <div class="toast-content">
          <div class="toast-title-row">
            <span class="toast-tag">{{ activeDetection.typeName }}</span>
            <span class="toast-title">{{ activeDetection.summary }}</span>
            <button class="toast-close" :title="pickText('忽略', 'Dismiss')" @click="dismissDetection">
              <X :size="13" />
            </button>
          </div>
          <div class="toast-preview">{{ activeDetection.preview }}</div>
          <div class="toast-actions">
            <button
              v-for="act in activeDetection.actions"
              :key="act.toolId"
              class="tb-btn tb-btn-primary tb-btn-sm action-btn"
              @click="handleSmartAction(act)"
            >
              <span>{{ act.label }}</span>
              <ArrowRight :size="11" />
            </button>
            <button class="tb-btn tb-btn-sm" @click="dismissDetection">{{ pickText('忽略', 'Dismiss') }}</button>
            <button
              class="toast-setting-link"
              :title="pickText('临时关闭自动弹窗', 'Disable automatic clipboard toast')"
              @click="toggleAutoDetection"
            >
              {{ pickText('不再自动弹出', 'Disable auto-popup') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 左侧快捷二级侧边栏 -->
    <Sidebar
      :active-id="state.activeToolId"
      :favorites="state.favorites"
      :recents="state.recents"
      :selected-category="state.selectedCategory"
      :smart-detect-enabled="smartDetectionEnabled"
      @select="selectTool"
      @update:category="(cat: ToolCategory) => state.selectedCategory = cat"
      @toggle-favorite="toggleFavorite"
      @trigger-detect="checkClipboardSmartDetection(true)"
      @toggle-detect-setting="toggleAutoDetection"
    />

    <!-- 右侧工具主体工作区 -->
    <main class="workbench">
      <div class="workbench-header">
        <ToolHeader
          :title="getToolName(currentTool, locale)"
          :description="getToolDesc(currentTool, locale)"
          :is-favorite="isCurrentFavorite"
          @toggle-favorite="toggleFavorite(currentTool.id)"
        />
      </div>

      <div class="workbench-body">
        <!-- 异步加载 Loading 状态 -->
        <div v-if="isLoading" class="loading-panel">
          <div class="spinner"></div>
          <div class="loading-text">{{ pickText('按需加载工具模块中...', 'Loading tool module...') }}</div>
        </div>

        <!-- 错误状态 -->
        <div v-else-if="loadError" class="error-panel">
          <div class="error-title">{{ pickText('装载失败', 'Failed to load tool') }}</div>
          <div class="error-desc">{{ loadError }}</div>
          <button class="retry-btn" @click="loadToolComponent(state.activeToolId)">{{ pickText('重试加载', 'Retry') }}</button>
        </div>

        <!-- 动态缓存工作台工具 -->
        <div v-else class="tool-viewport">
          <KeepAlive :max="12">
            <component
              :is="componentMap[state.activeToolId]"
              v-if="componentMap[state.activeToolId]"
              :key="state.activeToolId"
              @navigate="handleToolNavigate"
            />
          </KeepAlive>
        </div>
      </div>
    </main>
  </div>
</template>

<style>
/* DevToys 全局宿主自适应重置与变量回退 */
.devtoys-app {
  display: flex;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  overflow: hidden;

  /* 桥接拓展变量，使其动态跟随宿主主题（深色/浅色） */
  --color-surface-soft: var(--color-surface-2, var(--color-surface));
  --color-surface-hover: color-mix(in srgb, var(--color-surface-2, var(--color-surface)) 80%, var(--color-line));
  --color-ink-base: var(--color-ink);
  --color-ink-strong: var(--color-ink);
  --color-line-soft: var(--color-line);
  --color-brand-subtle: color-mix(in srgb, var(--color-brand) 15%, transparent);
  --color-brand-ink: var(--primary-foreground, var(--color-canvas));
}

.devtoys-app * {
  box-sizing: border-box;
}

/* 统一精致滚动条 */
.devtoys-app ::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.devtoys-app ::-webkit-scrollbar-track {
  background: transparent;
}
.devtoys-app ::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--color-ink) 18%, transparent);
  border-radius: 4px;
}
.devtoys-app ::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, var(--color-ink) 30%, transparent);
}
</style>

<style scoped>
.workbench {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  background: var(--color-canvas);
  overflow: hidden;
}

.workbench-header {
  padding: 16px 24px 0 24px;
  flex-shrink: 0;
}

.workbench-body {
  flex: 1;
  padding: 0 24px 20px 24px;
  overflow-y: auto;
  min-height: 0;
}

.tool-viewport {
  width: 100%;
  min-height: 100%;
}

/* 加载动画 */
.loading-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 240px;
  gap: 12px;
}

.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid color-mix(in srgb, var(--color-ink) 12%, transparent);
  border-top-color: var(--color-brand);
  border-radius: 50%;
  animation: devtoys-spin 0.8s linear infinite;
}

@keyframes devtoys-spin {
  to {
    transform: rotate(360deg);
  }
}

.loading-text {
  font-size: 13px;
  color: var(--color-ink-muted);
}

/* 错误重试 */
.error-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 240px;
  gap: 8px;
}

.error-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-danger);
}

.error-desc {
  font-size: 12.5px;
  color: var(--color-ink-muted);
}

.retry-btn {
  margin-top: 8px;
  padding: 6px 14px;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
  transition: all 0.15s ease;
}

.retry-btn:hover {
  background: var(--color-brand);
  color: var(--color-brand-ink);
}

/* 剪贴板聚焦智能感知悬浮卡片 */
.smart-detection-toast {
  position: absolute;
  top: 16px;
  right: 24px;
  z-index: 100;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 440px;
  padding: 12px 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-brand);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
  backdrop-filter: blur(12px);
}

.toast-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--color-brand) 16%, transparent);
  color: var(--color-brand);
  flex-shrink: 0;
}

.toast-content {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  min-width: 0;
}

.toast-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toast-tag {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--color-brand);
  color: var(--color-brand-ink);
}

.toast-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-ink);
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toast-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  border-radius: 4px;
}

.toast-close:hover {
  background: var(--color-surface-2);
  color: var(--color-ink);
}

.toast-preview {
  font-family: ui-monospace, monospace;
  font-size: 11.5px;
  color: var(--color-ink-muted);
  background: var(--color-canvas);
  padding: 4px 8px;
  border-radius: 4px;
  border: 1px solid var(--color-line);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toast-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 2px;
}

.toast-actions .action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.toast-setting-link {
  font-size: 11px;
  color: var(--color-ink-muted);
  background: transparent;
  border: none;
  cursor: pointer;
  margin-left: auto;
  padding: 2px 4px;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.toast-setting-link:hover {
  color: var(--color-ink);
}

/* 进退场动画 */
.slide-fade-enter-active {
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-fade-leave-active {
  transition: all 0.2s cubic-bezier(0.4, 0, 1, 1);
}
.slide-fade-enter-from,
.slide-fade-leave-to {
  transform: translateY(-12px) scale(0.96);
  opacity: 0;
}
</style>
