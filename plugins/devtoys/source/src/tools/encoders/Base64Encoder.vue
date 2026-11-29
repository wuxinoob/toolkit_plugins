<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import UrlParamsParser from './UrlParamsParser.vue';
import { usePendingPayload } from '@/services/clipboard';
import { ArrowRightLeft, FileCode, Link } from '@lucide/vue';

const currentTab = ref<'text' | 'url-params'>('text');

const inputVal = ref('Hello 前端常用小工具！🎯');
const outputVal = ref('');
const errorMsg = ref('');
const isUrlSafe = ref(false);
const mode = ref<'encode' | 'decode'>('encode');

// UTF-8 安全 Base64 编码
const utf8ToBase64 = (str: string, urlSafe: boolean): string => {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  let base64 = btoa(binary);
  if (urlSafe) {
    base64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return base64;
};

// UTF-8 安全 Base64 解码
const base64ToUtf8 = (base64: string): string => {
  let cleaned = base64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (cleaned.length % 4 !== 0) {
    cleaned += '=';
  }
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
};

const convert = () => {
  errorMsg.value = '';
  if (!inputVal.value) {
    outputVal.value = '';
    return;
  }
  try {
    if (mode.value === 'encode') {
      outputVal.value = utf8ToBase64(inputVal.value, isUrlSafe.value);
    } else {
      outputVal.value = base64ToUtf8(inputVal.value);
    }
  } catch (err: any) {
    errorMsg.value = err.message || 'Base64 解析失败（非合法 Base64 字符流）';
  }
};

usePendingPayload('base64-encoder', (payload) => {
  if (payload.text) {
    currentTab.value = 'text';
    mode.value = 'decode';
    inputVal.value = payload.text;
    convert();
  }
});

const switchMode = () => {
  mode.value = mode.value === 'encode' ? 'decode' : 'encode';
  if (outputVal.value) {
    const temp = inputVal.value;
    inputVal.value = outputVal.value;
    outputVal.value = temp;
  }
  convert();
};

convert();
</script>

<template>
  <div class="base64-container">
    <!-- 顶部子分支标签切换 -->
    <div class="sub-tabs">
      <button
        class="sub-tab-btn"
        :class="{ active: currentTab === 'text' }"
        @click="currentTab = 'text'"
      >
        <FileCode :size="13" />
        <span>文本 Base64 编解码</span>
      </button>
      <button
        class="sub-tab-btn"
        :class="{ active: currentTab === 'url-params' }"
        @click="currentTab = 'url-params'"
      >
        <Link :size="13" />
        <span>URL 参数与 Base64 嵌套拆解</span>
      </button>
    </div>

    <!-- 分支 1：文本 Base64 编解码 -->
    <template v-if="currentTab === 'text'">
      <div class="toolbar">
        <div class="toolbar-group">
          <span class="toolbar-label">模式:</span>
          <button class="mode-btn" @click="switchMode">
            <span>{{ mode === 'encode' ? '编码 (Encode)' : '解码 (Decode)' }}</span>
            <ArrowRightLeft :size="13" />
          </button>
        </div>

        <label class="checkbox-label">
          <input
            v-model="isUrlSafe"
            type="checkbox"
            @change="convert"
          />
          <span>URL 安全 Base64 (使用 - 和 _ 替换 + 和 /)</span>
        </label>

        <button class="tb-btn tb-btn-primary execute-btn" @click="convert">
          执行
        </button>
      </div>

      <div class="editors-grid">
        <CodeEditor
          v-model="inputVal"
          :label="mode === 'encode' ? '输入原始文本' : '输入 Base64 字符串'"
          placeholder="在此输入文本..."
          :error="errorMsg"
          :rows="15"
          @update:model-value="convert"
        />
        <CodeEditor
          :model-value="outputVal"
          :label="mode === 'encode' ? '输出 Base64' : '解码后文本'"
          placeholder="结果将在此显示..."
          readonly
          :rows="15"
        />
      </div>
    </template>

    <!-- 分支 2：URL 参数拆解与 Base64 嵌套支持 -->
    <template v-else>
      <UrlParamsParser />
    </template>
  </div>
</template>

<style scoped>
.base64-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sub-tabs {
  display: flex;
  gap: 6px;
  padding: 4px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 6px;
  border: 1px solid var(--color-line);
  align-self: flex-start;
}

.sub-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  font-size: 12px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.sub-tab-btn:hover {
  color: var(--color-ink);
}

.sub-tab-btn.active {
  background: var(--color-surface);
  color: var(--color-brand);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 8px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.toolbar-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.toolbar-label {
  font-size: 12px;
  color: var(--color-ink-muted);
}

.mode-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-brand);
  cursor: pointer;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--color-ink);
  cursor: pointer;
}

.execute-btn {
  margin-left: auto;
  padding: 3px 12px;
  font-size: 12px;
}

.editors-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 768px) {
  .editors-grid {
    grid-template-columns: 1fr;
  }
}
</style>
