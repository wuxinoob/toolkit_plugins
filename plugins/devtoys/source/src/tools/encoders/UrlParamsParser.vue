<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue';
import { clipboardService, usePendingPayload } from '@/services/clipboard';
import { notifyService } from '@/services/notify';
import {
  Plus,
  Trash2,
  Copy,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Check,
  FileCode,
  ArrowRightLeft
} from '@lucide/vue';

interface QueryParamItem {
  id: string;
  enabled: boolean;
  key: string;
  value: string;
  // Base64 嵌套识别与展开
  isBase64Detected: boolean;
  isBase64Decoded: boolean;
  originalBase64: string;
}

const defaultUrl = 'https://api.example.com/v1/auth/callback?service=toolkit&state=eyJ1c2VySWQiOjEwMiwicm9sZSI6ImFkbWluIn0%3D&redirect=https%3A%2F%2Ftan18.dev%2Fdashboard&version=2.0#section-profile';

const rawUrl = ref(defaultUrl);

usePendingPayload('url-params-parser', (payload) => {
  if (payload.text) {
    rawUrl.value = payload.text;
  }
});
const baseUrl = ref('');
const hash = ref('');
const errorMsg = ref('');
const paramList = ref<QueryParamItem[]>([]);

let isInternalUpdating = false;

// 检查字符串是否为 Base64 编码
function detectBase64(str: string): { isBase64: boolean; decoded: string } {
  const trimmed = str.trim();
  if (!trimmed || trimmed.length < 4) return { isBase64: false, decoded: '' };

  // 排除单纯的数字、或者带有 URL 特殊分隔符的普通路径
  if (/^\d+$/.test(trimmed) || /^[a-zA-Z0-9]+$/.test(trimmed) && trimmed.length < 8) {
    return { isBase64: false, decoded: '' };
  }

  try {
    let b64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';

    // 检查 base64 字符集合法性
    if (!/^[A-Za-z0-9+/=]+$/.test(b64)) return { isBase64: false, decoded: '' };

    const binary = atob(b64);
    if (!binary || binary.length === 0) return { isBase64: false, decoded: '' };

    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);

    // 解码结果必须是有意义的文本（例如 JSON 或可打印 ASCII/中文）
    if (/[\x00-\x08\x0E-\x1F]/.test(decoded)) return { isBase64: false, decoded: '' };
    if (decoded.startsWith('{') || decoded.startsWith('[') || decoded.startsWith('http') || decoded.includes('=')) {
      return { isBase64: true, decoded };
    }
    return { isBase64: true, decoded };
  } catch {
    return { isBase64: false, decoded: '' };
  }
}

// 解析 URL 到表格
function parseUrlToTable() {
  if (isInternalUpdating) return;
  errorMsg.value = '';

  const input = rawUrl.value.trim();
  if (!input) {
    baseUrl.value = '';
    hash.value = '';
    paramList.value = [];
    return;
  }

  try {
    let parsed: URL;
    let isRelative = false;

    if (input.startsWith('http://') || input.startsWith('https://') || input.startsWith('//') || input.includes('://')) {
      parsed = new URL(input);
    } else {
      parsed = new URL(input, 'https://dummy.local');
      isRelative = true;
    }

    if (isRelative) {
      const qIndex = input.indexOf('?');
      const hIndex = input.indexOf('#');
      if (qIndex !== -1) {
        baseUrl.value = input.substring(0, qIndex);
      } else if (hIndex !== -1) {
        baseUrl.value = input.substring(0, hIndex);
      } else {
        baseUrl.value = input;
      }
    } else {
      baseUrl.value = `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
    }

    hash.value = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;

    const list: QueryParamItem[] = [];
    parsed.searchParams.forEach((val, key) => {
      const b64Check = detectBase64(val);
      list.push({
        id: Math.random().toString(36).substring(2, 9),
        enabled: true,
        key,
        value: val,
        isBase64Detected: b64Check.isBase64,
        isBase64Decoded: false,
        originalBase64: val
      });
    });

    paramList.value = list;
  } catch (err: any) {
    errorMsg.value = `URL 格式解析错误: ${err?.message || String(err)}`;
  }
}

// 从表格重新拼装 URL
function rebuildUrlFromTable() {
  if (isInternalUpdating) return;
  isInternalUpdating = true;

  try {
    const base = baseUrl.value.trim() || 'https://example.com';
    let assembled = base;

    const activeParams = paramList.value.filter(p => p.enabled && (p.key || p.value));
    if (activeParams.length > 0) {
      const searchParts = activeParams.map(p => {
        const k = encodeURIComponent(p.key);
        // 如果当前是 Base64 解码状态，拼装时自动重新编码回 Base64
        let v = p.value;
        if (p.isBase64Decoded) {
          try {
            const bytes = new TextEncoder().encode(p.value);
            let bin = '';
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            v = btoa(bin);
          } catch {
            v = p.value;
          }
        }
        return `${k}=${encodeURIComponent(v)}`;
      });
      assembled += '?' + searchParts.join('&');
    }

    if (hash.value.trim()) {
      assembled += '#' + hash.value.trim();
    }

    rawUrl.value = assembled;
  } finally {
    setTimeout(() => {
      isInternalUpdating = false;
    }, 50);
  }
}

// 切换某个参数的 Base64 明文/密文展开
function toggleBase64Decode(item: QueryParamItem) {
  if (item.isBase64Decoded) {
    // 恢复为 Base64 密文
    try {
      const bytes = new TextEncoder().encode(item.value);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      item.value = btoa(bin);
    } catch {
      item.value = item.originalBase64;
    }
    item.isBase64Decoded = false;
  } else {
    // 解码为明文显示
    const check = detectBase64(item.value);
    if (check.isBase64) {
      item.originalBase64 = item.value;
      item.value = check.decoded;
      item.isBase64Decoded = true;
    } else {
      notifyService.warning('未能识别为有效的 Base64 编码');
    }
  }
  rebuildUrlFromTable();
}

// 操作方法
function addParam() {
  paramList.value.push({
    id: Math.random().toString(36).substring(2, 9),
    enabled: true,
    key: '',
    value: '',
    isBase64Detected: false,
    isBase64Decoded: false,
    originalBase64: ''
  });
}

function removeParam(index: number) {
  paramList.value.splice(index, 1);
  rebuildUrlFromTable();
}

function clearAllParams() {
  paramList.value = [];
  rebuildUrlFromTable();
}

async function copyFullUrl() {
  const success = await clipboardService.copy(rawUrl.value);
  if (success) notifyService.success('完整 URL 已复制到剪贴板');
}

async function copyAsJson() {
  const obj: Record<string, string> = {};
  paramList.value.filter(p => p.enabled && p.key).forEach(p => {
    obj[p.key] = p.value;
  });
  const jsonStr = JSON.stringify(obj, null, 2);
  const success = await clipboardService.copy(jsonStr);
  if (success) notifyService.success('参数已转为 JSON 键值对并复制');
}

async function copyQueryStringOnly() {
  const qIndex = rawUrl.value.indexOf('?');
  const hIndex = rawUrl.value.indexOf('#');
  let qs = '';
  if (qIndex !== -1) {
    qs = hIndex !== -1 ? rawUrl.value.substring(qIndex, hIndex) : rawUrl.value.substring(qIndex);
  }
  if (!qs) qs = '?';
  const success = await clipboardService.copy(qs);
  if (success) notifyService.success('Query 参数字符串已复制');
}

// 监听
watch(rawUrl, () => {
  parseUrlToTable();
});

// 初始化
parseUrlToTable();
</script>

<template>
  <div class="url-parser-container">
    <!-- 顶部操作条 -->
    <div class="toolbar">
      <div class="toolbar-title">
        <span>URL 结构与参数拆解</span>
        <span class="count-badge">{{ paramList.length }} 个参数</span>
      </div>

      <div class="toolbar-actions">
        <button class="tb-btn tb-btn-sm" @click="rawUrl = defaultUrl">
          <RefreshCw :size="12" />
          <span>载入示例</span>
        </button>
        <button class="tb-btn tb-btn-sm" @click="copyAsJson">
          <FileCode :size="12" />
          <span>复制为 JSON</span>
        </button>
        <button class="tb-btn tb-btn-sm" @click="copyQueryStringOnly">
          <Copy :size="12" />
          <span>复制 Query</span>
        </button>
        <button class="tb-btn tb-btn-primary tb-btn-sm" @click="copyFullUrl">
          <Copy :size="12" />
          <span>复制最终 URL</span>
        </button>
      </div>
    </div>

    <!-- 原始 URL 输入 / 组装区域 -->
    <div class="url-input-card">
      <div class="card-label-row">
        <span class="card-label">完整 URL 输入 / 实时拼装输出:</span>
        <span v-if="errorMsg" class="error-inline">{{ errorMsg }}</span>
      </div>
      <div class="url-textarea-wrap">
        <textarea
          v-model="rawUrl"
          class="url-textarea"
          placeholder="粘贴完整 URL (如 https://example.com/api?a=1&b=2) 或纯 Query 字符串..."
          rows="3"
          spellcheck="false"
        ></textarea>
      </div>
    </div>

    <!-- URL 元信息（基础路径与 Hash） -->
    <div class="meta-grid">
      <div class="meta-field">
        <label class="meta-label">协议与路径 (Base URL):</label>
        <input
          v-model="baseUrl"
          type="text"
          class="tb-input meta-input"
          placeholder="https://example.com/api"
          spellcheck="false"
          @input="rebuildUrlFromTable"
        />
      </div>
      <div class="meta-field hash-field">
        <label class="meta-label">锚点 (#Hash):</label>
        <div class="hash-input-wrap">
          <span class="hash-prefix">#</span>
          <input
            v-model="hash"
            type="text"
            class="tb-input meta-input hash-input"
            placeholder="anchor"
            spellcheck="false"
            @input="rebuildUrlFromTable"
          />
        </div>
      </div>
    </div>

    <!-- Query 参数表格 -->
    <div class="params-section">
      <div class="params-header">
        <div class="params-title">
          <span>Query 键值对明细列表</span>
          <span class="params-hint">修改下方键值对或增删参数，上方 URL 将自动实时同步编码</span>
        </div>
        <div class="params-btns">
          <button class="tb-btn tb-btn-sm" @click="addParam">
            <Plus :size="12" />
            <span>新增参数</span>
          </button>
          <button
            v-if="paramList.length > 0"
            class="tb-btn tb-btn-danger tb-btn-sm"
            @click="clearAllParams"
          >
            <Trash2 :size="12" />
            <span>清空全部</span>
          </button>
        </div>
      </div>

      <!-- 参数列表 -->
      <div v-if="paramList.length > 0" class="params-table">
        <div class="table-head">
          <span class="col-check">启用</span>
          <span class="col-key">参数名 (Key)</span>
          <span class="col-val">参数值 (Value - 自动解码)</span>
          <span class="col-ops">操作</span>
        </div>

        <div class="table-body">
          <div
            v-for="(item, idx) in paramList"
            :key="item.id"
            class="param-row"
            :class="{ disabled: !item.enabled }"
          >
            <!-- 勾选启用 -->
            <div class="col-check">
              <input
                v-model="item.enabled"
                type="checkbox"
                class="tb-checkbox"
                title="勾选/取消此参数"
                @change="rebuildUrlFromTable"
              />
            </div>

            <!-- 参数名 -->
            <div class="col-key">
              <input
                v-model="item.key"
                type="text"
                class="tb-input cell-input"
                placeholder="key"
                spellcheck="false"
                @input="rebuildUrlFromTable"
              />
            </div>

            <!-- 参数值 -->
            <div class="col-val">
              <div class="val-input-wrapper">
                <input
                  v-model="item.value"
                  type="text"
                  class="tb-input cell-input"
                  :placeholder="item.isBase64Decoded ? 'Base64 明文内容...' : 'value'"
                  spellcheck="false"
                  @input="rebuildUrlFromTable"
                />
                <!-- Base64 识别与解密展开胶囊按钮 -->
                <button
                  v-if="item.isBase64Detected || item.isBase64Decoded"
                  class="b64-badge-btn"
                  :class="{ active: item.isBase64Decoded }"
                  :title="item.isBase64Decoded ? '点击重新收拢为 Base64 密文' : '检测到嵌套 Base64，点击一键展开明文编辑'"
                  @click="toggleBase64Decode(item)"
                >
                  <Sparkles :size="11" />
                  <span>{{ item.isBase64Decoded ? '明文 (Base64)' : 'Base64' }}</span>
                </button>
              </div>
            </div>

            <!-- 操作 -->
            <div class="col-ops">
              <button
                class="icon-btn danger"
                title="删除此参数"
                @click="removeParam(idx)"
              >
                <Trash2 :size="13" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <div v-else class="empty-table">
        <span>当前 URL 没有任何 Query 参数</span>
        <button class="tb-btn tb-btn-sm" style="margin-top: 8px;" @click="addParam">
          <Plus :size="12" />
          <span>添加第一个参数</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.url-parser-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 8px 12px;
  background: var(--color-surface-2);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.toolbar-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.count-badge {
  font-size: 11px;
  background: color-mix(in srgb, var(--color-brand) 18%, transparent);
  color: var(--color-brand);
  padding: 1px 6px;
  border-radius: 10px;
}

.toolbar-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* 顶部 URL 输入卡片 */
.url-input-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.card-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink);
}

.error-inline {
  font-size: 11.5px;
  color: var(--color-danger);
}

.url-textarea-wrap {
  position: relative;
}

.url-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid var(--color-input);
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: ui-monospace, "Cascadia Code", "Fira Code", monospace;
  font-size: 12px;
  line-height: 1.5;
  resize: vertical;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.url-textarea:focus {
  border-color: var(--color-brand);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-brand) 20%, transparent);
}

/* Meta 基础路径与 Hash */
.meta-grid {
  display: grid;
  grid-template-columns: 3fr 1fr;
  gap: 12px;
}

@media (max-width: 640px) {
  .meta-grid {
    grid-template-columns: 1fr;
  }
}

.meta-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.meta-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--color-ink-muted);
}

.meta-input {
  height: 32px;
  padding: 0 9px;
  font-size: 12px;
  font-family: ui-monospace, monospace;
}

.hash-input-wrap {
  display: flex;
  align-items: center;
  position: relative;
}

.hash-prefix {
  position: absolute;
  left: 9px;
  color: var(--color-ink-muted);
  font-family: ui-monospace, monospace;
  font-size: 13px;
  pointer-events: none;
}

.hash-input {
  padding-left: 22px;
}

/* 参数表格 */
.params-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  border-radius: 6px;
  padding: 12px;
}

.params-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.params-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.params-title span:first-child {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.params-hint {
  font-size: 11px;
  color: var(--color-ink-muted);
}

.params-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 表格容器 */
.params-table {
  border: 1px solid var(--color-line);
  border-radius: 6px;
  overflow: hidden;
  background: var(--color-canvas);
}

.table-head {
  display: grid;
  grid-template-columns: 44px 1.2fr 2fr 44px;
  align-items: center;
  padding: 6px 10px;
  background: var(--color-surface-2);
  border-bottom: 1px solid var(--color-line);
  font-size: 11px;
  font-weight: 600;
  color: var(--color-ink-muted);
}

.table-body {
  display: flex;
  flex-direction: column;
}

.param-row {
  display: grid;
  grid-template-columns: 44px 1.2fr 2fr 44px;
  align-items: center;
  padding: 6px 10px;
  border-bottom: 1px solid var(--color-line);
  transition: background 0.15s ease;
}

.param-row:last-child {
  border-bottom: none;
}

.param-row:hover {
  background: color-mix(in srgb, var(--color-ink) 2%, transparent);
}

.param-row.disabled {
  opacity: 0.55;
}

.col-check {
  display: flex;
  align-items: center;
  justify-content: center;
}

.tb-checkbox {
  cursor: pointer;
}

.cell-input {
  height: 28px;
  padding: 0 8px;
  font-size: 12px;
  font-family: ui-monospace, monospace;
}

.val-input-wrapper {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}

.val-input-wrapper .cell-input {
  flex: 1;
}

.b64-badge-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 24px;
  padding: 0 6px;
  font-size: 10.5px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2);
  color: var(--color-brand);
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
}

.b64-badge-btn:hover {
  background: var(--color-brand);
  color: var(--color-brand-ink);
  border-color: var(--color-brand);
}

.b64-badge-btn.active {
  background: var(--color-brand);
  color: var(--color-brand-ink);
  border-color: var(--color-brand);
}

.col-ops {
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.icon-btn.danger:hover {
  background: color-mix(in srgb, var(--color-danger) 15%, transparent);
  color: var(--color-danger);
}

.empty-table {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--color-ink-muted);
  font-size: 12px;
}
</style>
