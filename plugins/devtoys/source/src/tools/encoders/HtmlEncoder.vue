<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { ArrowRightLeft } from '@lucide/vue';

const inputVal = ref('<div class="header">\n  <h1>DevToys & 瑞士军刀</h1>\n  <p>支持 100% 纯前端离线运行 &amp; 特殊字符转义</p>\n</div>');
const outputVal = ref('');
const mode = ref<'encode' | 'decode'>('encode');

const htmlEntities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;'
};

const encodeHtml = (str: string): string => {
  return str.replace(/[&<>"'/]/g, (match) => htmlEntities[match] || match);
};

const decodeHtml = (str: string): string => {
  const doc = new DOMParser().parseFromString(str, 'text/html');
  return doc.documentElement.textContent || '';
};

const convert = () => {
  if (!inputVal.value) {
    outputVal.value = '';
    return;
  }
  if (mode.value === 'encode') {
    outputVal.value = encodeHtml(inputVal.value);
  } else {
    outputVal.value = decodeHtml(inputVal.value);
  }
};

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
  <div class="html-encoder-container">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="toolbar-label">模式:</span>
        <button class="mode-btn" @click="switchMode">
          <span>{{ mode === 'encode' ? '实体编码 (Encode)' : '实体解码 (Decode)' }}</span>
          <ArrowRightLeft :size="13" />
        </button>
      </div>

      <button class="tb-btn tb-btn-primary execute-btn" @click="convert">
        执行
      </button>
    </div>

    <div class="editors-grid">
      <CodeEditor
        v-model="inputVal"
        :label="mode === 'encode' ? '输入原始 HTML' : '输入含实体文本'"
        placeholder="在此输入文本..."
        :rows="15"
        @update:model-value="convert"
      />
      <CodeEditor
        :model-value="outputVal"
        :label="mode === 'encode' ? '编码后实体' : '解码后文本'"
        placeholder="结果将在此显示..."
        readonly
        :rows="15"
      />
    </div>
  </div>
</template>

<style scoped>
.html-encoder-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
