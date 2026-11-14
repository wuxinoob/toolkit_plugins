<script setup lang="ts">
import { ref, computed } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { copyText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy } from '@lucide/vue';

const text = ref('The quick brown fox jumps over the lazy dog. 这是一个用于分析文本统计与大小写转换的 DevToys 工具！');

// 统计指标
const stats = computed(() => {
  const str = text.value;
  const chars = str.length;
  const charsNoSpaces = str.replace(/\s/g, '').length;
  const words = str.trim() ? str.trim().split(/\s+/).length : 0;
  const lines = str ? str.split('\n').length : 0;
  const sentences = str ? str.split(/[.!?。！？]+/).filter(Boolean).length : 0;
  const paragraphs = str ? str.split(/\n\s*\n/).filter(Boolean).length : 0;
  const bytes = new TextEncoder().encode(str).length;

  return {
    chars,
    charsNoSpaces,
    words,
    lines,
    sentences,
    paragraphs,
    bytes
  };
});

// 大小写风格转换
const toWordsArray = (str: string): string[] => {
  return str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
};

const transforms = computed(() => {
  const str = text.value;
  if (!str) return [];

  const words = toWordsArray(str);

  const lower = str.toLowerCase();
  const upper = str.toUpperCase();
  const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const camel = words.map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const pascal = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const snake = words.map(w => w.toLowerCase()).join('_');
  const kebab = words.map(w => w.toLowerCase()).join('-');
  const constant = words.map(w => w.toUpperCase()).join('_');

  return [
    { label: 'lowercase', val: lower },
    { label: 'UPPERCASE', val: upper },
    { label: 'Title Case', val: title },
    { label: 'camelCase', val: camel },
    { label: 'PascalCase', val: pascal },
    { label: 'snake_case', val: snake },
    { label: 'kebab-case', val: kebab },
    { label: 'CONSTANT_CASE', val: constant },
  ];
});

const copyVal = async (val: string, label: string) => {
  const ok = await copyText(val);
  if (ok) notify(`已复制 ${label}`, 'success');
};

const applyTransform = (val: string) => {
  text.value = val;
  notify('已应用转换结果到输入区', 'info');
};
</script>

<template>
  <div class="inspector-container">
    <!-- 指标卡片网格 -->
    <div class="metrics-grid">
      <div class="metric-card">
        <span class="m-val">{{ stats.chars }}</span>
        <span class="m-label">总字符数</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.charsNoSpaces }}</span>
        <span class="m-label">字符 (无空格)</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.words }}</span>
        <span class="m-label">词数 (Words)</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.lines }}</span>
        <span class="m-label">总行数</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.sentences }}</span>
        <span class="m-label">句子数</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.paragraphs }}</span>
        <span class="m-label">段落数</span>
      </div>
      <div class="metric-card">
        <span class="m-val">{{ stats.bytes }}</span>
        <span class="m-label">字节数 (Bytes)</span>
      </div>
    </div>

    <!-- 输入区 -->
    <CodeEditor
      v-model="text"
      label="输入或粘贴文本"
      placeholder="在此输入文本..."
      :rows="8"
    />

    <!-- 大小写风格转换列表 -->
    <div class="transforms-card">
      <h3 class="trans-title">命名风格与大小写转换</h3>
      <div class="trans-list">
        <div v-for="t in transforms" :key="t.label" class="trans-row">
          <span class="trans-name">{{ t.label }}</span>
          <span class="trans-val mono">{{ t.val }}</span>
          <div class="trans-actions">
            <button class="action-btn" title="替换输入" @click="applyTransform(t.val)">
              应用
            </button>
            <button class="action-btn" title="复制" @click="copyVal(t.val, t.label)">
              <Copy :size="12" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.inspector-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: 10px;
}

.metric-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px 8px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  text-align: center;
}

.m-val {
  font-size: 18px;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  color: var(--color-brand);
}

.m-label {
  font-size: 11px;
  color: var(--color-ink-muted);
  margin-top: 2px;
}

.transforms-card {
  padding: 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.trans-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--color-ink);
}

.trans-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.trans-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 4px;
  gap: 10px;
}

.trans-name {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink-muted);
  min-width: 120px;
}

.trans-val.mono {
  flex: 1;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 12.5px;
  color: var(--color-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trans-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  font-size: 11px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
}

.action-btn:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}
</style>
