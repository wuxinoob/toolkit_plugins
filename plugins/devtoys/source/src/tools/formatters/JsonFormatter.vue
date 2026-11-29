<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { AlignLeft, Minimize2, ArrowUpDown } from '@lucide/vue';
import { usePendingPayload } from '@/services/clipboard';

const inputVal = ref('{"app":"DevToys","version":"1.0.0","settings":{"theme":"dark","offline":true},"tags":["developer","swiss-knife","tools"]}');
const outputVal = ref('');
const errorMsg = ref('');
const indent = ref<number | string>(2);
const sortKeys = ref<boolean>(false);

usePendingPayload('json-formatter', (payload) => {
  if (payload.text) {
    inputVal.value = payload.text;
    formatJson();
  }
});

const sortObjectKeys = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(sortObjectKeys);
  } else if (obj !== null && typeof obj === 'object') {
    const sorted: Record<string, any> = {};
    Object.keys(obj)
      .sort()
      .forEach(key => {
        sorted[key] = sortObjectKeys(obj[key]);
      });
    return sorted;
  }
  return obj;
};

const formatJson = () => {
  errorMsg.value = '';
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }
  try {
    let parsed = JSON.parse(inputVal.value);
    if (sortKeys.value) {
      parsed = sortObjectKeys(parsed);
    }
    const indentVal = indent.value === '\t' ? '\t' : Number(indent.value);
    outputVal.value = JSON.stringify(parsed, null, indentVal);
  } catch (err: any) {
    errorMsg.value = err.message || 'JSON 语法解析错误';
  }
};

const minifyJson = () => {
  errorMsg.value = '';
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }
  try {
    const parsed = JSON.parse(inputVal.value);
    outputVal.value = JSON.stringify(parsed);
  } catch (err: any) {
    errorMsg.value = err.message || 'JSON 语法解析错误';
  }
};

const toggleSort = () => {
  sortKeys.value = !sortKeys.value;
  formatJson();
};

formatJson();
</script>

<template>
  <div class="json-formatter-container">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="toolbar-label">缩进样式:</span>
        <select v-model="indent" class="select-input" @change="formatJson">
          <option :value="2">2 个空格</option>
          <option :value="4">4 个空格</option>
          <option value="\t">Tab 制表符</option>
        </select>
      </div>

      <button
        class="opt-btn"
        :class="{ active: sortKeys }"
        @click="toggleSort"
      >
        <ArrowUpDown :size="13" />
        <span>字母排序键名 (Key Sort)</span>
      </button>

      <div class="action-buttons">
        <button class="tb-btn tb-btn-primary" @click="formatJson">
          <AlignLeft :size="13" />
          <span>格式化美化</span>
        </button>
        <button class="tb-btn" @click="minifyJson">
          <Minimize2 :size="13" />
          <span>压缩为一行</span>
        </button>
      </div>
    </div>

    <div class="editors-grid">
      <CodeEditor
        v-model="inputVal"
        label="输入 JSON 文本"
        placeholder="在此粘贴原始 JSON..."
        :error="errorMsg"
        :rows="18"
        @update:model-value="formatJson"
      />
      <CodeEditor
        :model-value="outputVal"
        label="格式化结果"
        placeholder="美化结果将在此显示..."
        readonly
        :rows="18"
      />
    </div>
  </div>
</template>

<style scoped>
.json-formatter-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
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

.select-input {
  padding: 3px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  outline: none;
}

.opt-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
}

.opt-btn.active {
  border-color: var(--color-brand);
  color: var(--color-brand);
  background: color-mix(in srgb, var(--color-brand) 8%, var(--color-surface));
}

.action-buttons {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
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
