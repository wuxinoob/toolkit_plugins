<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { AlignLeft, Minimize2 } from '@lucide/vue';

const sampleXml = '<root><project id="101" active="true"><name>DevToys Toolkit</name><features><item>Offline</item><item>Fast</item></features></project></root>';

const inputVal = ref(sampleXml);
const outputVal = ref('');
const errorMsg = ref('');
const indentSpaces = ref<number>(2);

const formatXmlString = (xml: string, step: number): string => {
  let formatted = '';
  let indent = 0;
  const pad = (n: number) => ' '.repeat(n * step);

  // 清洗现有换行和标签间多余空格
  const clean = xml.replace(/(>)\s*(<)/g, '$1\n$2').trim();
  const lines = clean.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // 自闭合标签或注释/声明 <?xml ...?> 或 <tag /> 或 <!DOCTYPE ...>
    if (line.match(/^<\?.*\?>/) || line.match(/^<!.*>/) || line.match(/<.*\/>/)) {
      formatted += pad(indent) + line + '\n';
    } else if (line.match(/^<\/.*>/)) {
      // 闭合标签 </tag>
      indent = Math.max(0, indent - 1);
      formatted += pad(indent) + line + '\n';
    } else if (line.match(/<[^\/].*>.*<\/[^>]+>/)) {
      // 单行包含起始和闭合 <tag>value</tag>
      formatted += pad(indent) + line + '\n';
    } else if (line.match(/<[^\/].*>/)) {
      // 起始标签 <tag>
      formatted += pad(indent) + line + '\n';
      indent++;
    } else {
      // 纯文本节点
      formatted += pad(indent) + line + '\n';
    }
  }

  return formatted.trim();
};

const formatXml = () => {
  errorMsg.value = '';
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }

  // 语法合规性检查
  const parser = new DOMParser();
  const doc = parser.parseFromString(inputVal.value, 'application/xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    errorMsg.value = parserError.textContent || 'XML 格式错误，存在未匹配的闭合标签';
  }

  outputVal.value = formatXmlString(inputVal.value, indentSpaces.value);
};

const minifyXml = () => {
  errorMsg.value = '';
  if (!inputVal.value.trim()) {
    outputVal.value = '';
    return;
  }
  outputVal.value = inputVal.value.replace(/>\s+</g, '><').trim();
};

formatXml();
</script>

<template>
  <div class="xml-formatter-container">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="toolbar-label">缩进空格:</span>
        <select v-model.number="indentSpaces" class="select-input" @change="formatXml">
          <option :value="2">2 个空格</option>
          <option :value="4">4 个空格</option>
        </select>
      </div>

      <div class="action-buttons">
        <button class="tb-btn tb-btn-primary" @click="formatXml">
          <AlignLeft :size="13" />
          <span>美化 XML</span>
        </button>
        <button class="tb-btn" @click="minifyXml">
          <Minimize2 :size="13" />
          <span>压缩为一行</span>
        </button>
      </div>
    </div>

    <div class="editors-grid">
      <CodeEditor
        v-model="inputVal"
        label="输入 XML / SVG 文本"
        placeholder="在此粘贴 XML 文本..."
        :error="errorMsg"
        :rows="18"
        @update:model-value="formatXml"
      />
      <CodeEditor
        :model-value="outputVal"
        label="格式化结果"
        placeholder="格式化 XML 将在此显示..."
        readonly
        :rows="18"
      />
    </div>
  </div>
</template>

<style scoped>
.xml-formatter-container {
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
