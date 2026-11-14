<script setup lang="ts">
import { ref } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';
import { RefreshCw } from '@lucide/vue';

const lang = ref<'latin' | 'chinese'>('latin');
const unit = ref<'paragraphs' | 'sentences' | 'words'>('paragraphs');
const count = ref<number>(3);
const startWithLorem = ref<boolean>(true);
const generatedText = ref<string>('');

const latinWords = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
  'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'
];

const chineseSentences = [
  '在数字化信息高度发展的今天，高效的工具链是开发者不可或缺的生产力基石。',
  '软件工程不仅是逻辑与架构的严谨推演，更是对系统易用性与人机交互美学的深度追求。',
  '离线优先与数据安全的设计理念，确保了在任何封闭或离线网络环境下都能稳定执行。',
  '从前端交互到后台调度，每一个细微的设计选择都在塑造最终的用户体验。',
  '模块化与松耦合原则使系统具备极强的可维护性，让复杂功能能够井然有序地平滑演进。',
  '持续优化算法复杂度与内存占用，始终是构建卓越轻量级工具集的关键所在。',
  '无论是格式化排版还是编码转换，纯粹直接的操作反馈总能带来令人愉悦的顺畅感。',
  '工欲善其事，必先利其器；行之有效的开发套件宛如指尖常备的精密瑞士军刀。'
];

const generateLatinSentence = (): string => {
  const len = Math.floor(Math.random() * 8) + 8;
  const words: string[] = [];
  for (let i = 0; i < len; i++) {
    const w = latinWords[Math.floor(Math.random() * latinWords.length)];
    words.push(w);
  }
  const s = words.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
};

const generateText = () => {
  const n = Math.max(1, Math.min(100, count.value || 1));

  if (lang.value === 'latin') {
    if (unit.value === 'words') {
      const words: string[] = [];
      if (startWithLorem.value) {
        words.push('Lorem', 'ipsum', 'dolor', 'sit', 'amet');
      }
      while (words.length < n) {
        words.push(latinWords[Math.floor(Math.random() * latinWords.length)]);
      }
      generatedText.value = words.slice(0, n).join(' ');
    } else if (unit.value === 'sentences') {
      const sentences: string[] = [];
      if (startWithLorem.value) {
        sentences.push('Lorem ipsum dolor sit amet, consectetur adipiscing elit.');
      }
      while (sentences.length < n) {
        sentences.push(generateLatinSentence());
      }
      generatedText.value = sentences.slice(0, n).join(' ');
    } else {
      const paras: string[] = [];
      for (let i = 0; i < n; i++) {
        const sentences: string[] = [];
        const sCount = Math.floor(Math.random() * 3) + 4;
        for (let j = 0; j < sCount; j++) {
          if (i === 0 && j === 0 && startWithLorem.value) {
            sentences.push('Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.');
          } else {
            sentences.push(generateLatinSentence());
          }
        }
        paras.push(sentences.join(' '));
      }
      generatedText.value = paras.join('\n\n');
    }
  } else {
    // 中文假文
    if (unit.value === 'words') {
      const chars = chineseSentences.join('').replace(/[，。；、]/g, '');
      let res = '';
      for (let i = 0; i < n; i++) {
        res += chars[Math.floor(Math.random() * chars.length)];
      }
      generatedText.value = res;
    } else if (unit.value === 'sentences') {
      const list: string[] = [];
      for (let i = 0; i < n; i++) {
        list.push(chineseSentences[i % chineseSentences.length]);
      }
      generatedText.value = list.join('');
    } else {
      const paras: string[] = [];
      for (let i = 0; i < n; i++) {
        const sCount = Math.floor(Math.random() * 2) + 3;
        const sList: string[] = [];
        for (let j = 0; j < sCount; j++) {
          sList.push(chineseSentences[(i * 3 + j) % chineseSentences.length]);
        }
        paras.push(sList.join(''));
      }
      generatedText.value = paras.join('\n\n');
    }
  }
};

generateText();
</script>

<template>
  <div class="lorem-container">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="toolbar-label">语言语种:</span>
        <select v-model="lang" class="select-input" @change="generateText">
          <option value="latin">拉丁文 (Classic Latin)</option>
          <option value="chinese">现代中文段落</option>
        </select>
      </div>

      <div class="toolbar-group">
        <span class="toolbar-label">生成类型:</span>
        <select v-model="unit" class="select-input" @change="generateText">
          <option value="paragraphs">段落 (Paragraphs)</option>
          <option value="sentences">句子 (Sentences)</option>
          <option value="words">字词 (Words)</option>
        </select>
      </div>

      <div class="toolbar-group">
        <span class="toolbar-label">数量:</span>
        <input
          v-model.number="count"
          type="number"
          min="1"
          max="50"
          class="num-input"
          @change="generateText"
        />
      </div>

      <label v-if="lang === 'latin'" class="checkbox-label">
        <input v-model="startWithLorem" type="checkbox" @change="generateText" />
        <span>以 "Lorem ipsum..." 开头</span>
      </label>

      <button class="tb-btn tb-btn-primary execute-btn" @click="generateText">
        <RefreshCw :size="13" />
        <span>重新生成</span>
      </button>
    </div>

    <CodeEditor
      :model-value="generatedText"
      label="生成结果"
      placeholder="生成内容将在此显示..."
      readonly
      :rows="18"
    />
  </div>
</template>

<style scoped>
.lorem-container {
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

.select-input {
  padding: 3px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  outline: none;
}

.num-input {
  width: 55px;
  padding: 3px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  outline: none;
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
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 12px;
  font-size: 12px;
}
</style>
