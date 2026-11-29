<script setup lang="ts">
import { ref } from 'vue';
import yaml from 'js-yaml';
import CodeEditor from '@/components/CodeEditor.vue';
import { ArrowRightLeft } from '@lucide/vue';
import { usePendingPayload } from '@/services/clipboard';

const inputVal = ref('{\n  "name": "前端常用小工具",\n  "version": "1.0.0",\n  "tools": [\n    "JSON <> YAML",\n    "Base64",\n    "JWT"\n  ],\n  "offline": true\n}');
const outputVal = ref('');
const errorMsg = ref('');
const indent = ref<number>(2);
const mode = ref<'json2yaml' | 'yaml2json'>('json2yaml');

const convert = () => {
  errorMsg.value = '';
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }

  try {
    if (mode.value === 'json2yaml') {
      const parsed = JSON.parse(inputVal.value);
      outputVal.value = yaml.dump(parsed, { indent: indent.value });
    } else {
      const parsed = yaml.load(inputVal.value);
      outputVal.value = JSON.stringify(parsed, null, indent.value);
    }
  } catch (err: any) {
    errorMsg.value = err.message || '转换解析失败';
  }
};

const switchMode = () => {
  mode.value = mode.value === 'json2yaml' ? 'yaml2json' : 'json2yaml';
  // 交换输入与输出
  if (outputVal.value) {
    const temp = inputVal.value;
    inputVal.value = outputVal.value;
    outputVal.value = temp;
  }
  convert();
};

// 初始转换
convert();

usePendingPayload('json-yaml', (payload) => {
  if (payload.text) {
    mode.value = 'json2yaml';
    inputVal.value = payload.text;
    convert();
  }
});
</script>

<template>
  <div class="converter-container">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="toolbar-label">转换模式:</span>
        <button class="mode-btn" @click="switchMode">
          <span>{{ mode === 'json2yaml' ? 'JSON ➔ YAML' : 'YAML ➔ JSON' }}</span>
          <ArrowRightLeft :size="13" />
        </button>
      </div>

      <div class="toolbar-group">
        <span class="toolbar-label">缩进空格:</span>
        <select v-model.number="indent" class="select-input" @change="convert">
          <option :value="2">2 个空格</option>
          <option :value="4">4 个空格</option>
        </select>
      </div>

      <button class="tb-btn tb-btn-primary execute-btn" @click="convert">
        立即转换
      </button>
    </div>

    <div class="editors-grid">
      <div class="editor-col">
        <CodeEditor
          v-model="inputVal"
          :label="mode === 'json2yaml' ? '输入 JSON' : '输入 YAML'"
          :placeholder="mode === 'json2yaml' ? '在此粘贴 JSON 文本...' : '在此粘贴 YAML 文本...'"
          :error="errorMsg"
          :rows="16"
          @update:model-value="convert"
        />
      </div>
      <div class="editor-col">
        <CodeEditor
          :model-value="outputVal"
          :label="mode === 'json2yaml' ? '输出 YAML' : '输出 JSON'"
          placeholder="转换结果将在此显示..."
          readonly
          :rows="16"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.converter-container {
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
  background: var(--color-surface-2);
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

.mode-btn:hover {
  background: var(--color-surface-2);
}

.select-input {
  padding: 2px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-input);
  background: var(--color-canvas);
  color: var(--color-ink);
  outline: none;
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
