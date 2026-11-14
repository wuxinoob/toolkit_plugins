<script setup lang="ts">
import { ref, computed } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';

const pattern = ref('([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})');
const testText = ref('你好，欢迎联系 support@example.com 或 admin@devtoys.io 获取支持！备用邮箱: test.user+dev@sub.company.org');
const replacePattern = ref('[$1 AT $2]');

const flagG = ref(true);
const flagI = ref(true);
const flagM = ref(true);
const flagS = ref(false);
const flagU = ref(true);

const errorMsg = ref('');

const currentRegex = computed(() => {
  errorMsg.value = '';
  if (!pattern.value) return null;

  let flags = '';
  if (flagG.value) flags += 'g';
  if (flagI.value) flags += 'i';
  if (flagM.value) flags += 'm';
  if (flagS.value) flags += 's';
  if (flagU.value) flags += 'u';

  try {
    return new RegExp(pattern.value, flags);
  } catch (err: any) {
    errorMsg.value = err.message || '正则表达式语法错误';
    return null;
  }
});

interface MatchResult {
  index: number;
  match: string;
  groups: string[];
}

const matchResults = computed<MatchResult[]>(() => {
  const reg = currentRegex.value;
  if (!reg || !testText.value) return [];

  const results: MatchResult[] = [];
  const text = testText.value;

  if (reg.global) {
    let m: RegExpExecArray | null;
    reg.lastIndex = 0;
    let safety = 0;
    while ((m = reg.exec(text)) !== null && safety < 1000) {
      safety++;
      results.push({
        index: m.index,
        match: m[0],
        groups: m.slice(1)
      });
      if (m.index === reg.lastIndex) reg.lastIndex++;
    }
  } else {
    const m = reg.exec(text);
    if (m) {
      results.push({
        index: m.index,
        match: m[0],
        groups: m.slice(1)
      });
    }
  }

  return results;
});

const replacedText = computed(() => {
  const reg = currentRegex.value;
  if (!reg || !testText.value) return '';
  try {
    return testText.value.replace(reg, replacePattern.value);
  } catch {
    return '';
  }
});
</script>

<template>
  <div class="regex-container">
    <!-- 正则表达式与 Flags 栏 -->
    <div class="pattern-card">
      <div class="pattern-input-row">
        <span class="regex-slash">/</span>
        <input
          v-model="pattern"
          type="text"
          class="pattern-input"
          placeholder="在此输入正则表达式..."
        />
        <span class="regex-slash">/</span>
        <div class="flags-group">
          <label class="flag-chip" :class="{ active: flagG }">
            <input v-model="flagG" type="checkbox" />
            <span>g</span>
          </label>
          <label class="flag-chip" :class="{ active: flagI }">
            <input v-model="flagI" type="checkbox" />
            <span>i</span>
          </label>
          <label class="flag-chip" :class="{ active: flagM }">
            <input v-model="flagM" type="checkbox" />
            <span>m</span>
          </label>
          <label class="flag-chip" :class="{ active: flagS }">
            <input v-model="flagS" type="checkbox" />
            <span>s</span>
          </label>
          <label class="flag-chip" :class="{ active: flagU }">
            <input v-model="flagU" type="checkbox" />
            <span>u</span>
          </label>
        </div>
      </div>

      <div v-if="errorMsg" class="error-banner">
        ⚠️ {{ errorMsg }}
      </div>
    </div>

    <!-- 测试文本输入 -->
    <CodeEditor
      v-model="testText"
      label="测试字符串 (Test String)"
      placeholder="在此粘贴待测试文本..."
      :rows="6"
    />

    <!-- 匹配结果集与捕获组 -->
    <div class="matches-card">
      <div class="matches-head">
        <span class="matches-title">
          匹配项 (共 {{ matchResults.length }} 处匹配)
        </span>
      </div>

      <div v-if="matchResults.length > 0" class="matches-list">
        <div v-for="(m, idx) in matchResults" :key="idx" class="match-item">
          <div class="match-main">
            <span class="match-tag">#{{ idx + 1 }} 索引 [{{ m.index }}]</span>
            <span class="match-val mono">{{ m.match }}</span>
          </div>

          <div v-if="m.groups.length > 0" class="groups-list">
            <span
              v-for="(g, gIdx) in m.groups"
              :key="gIdx"
              class="group-tag mono"
            >
              Group {{ gIdx + 1 }}: "{{ g }}"
            </span>
          </div>
        </div>
      </div>
      <div v-else class="no-matches">
        未匹配到任何内容
      </div>
    </div>

    <!-- 替换测试 -->
    <div class="replace-card">
      <div class="replace-head">
        <span class="replace-title">替换测试 (Replace Test)</span>
      </div>
      <div class="replace-input-row">
        <label class="replace-label">替换模板:</label>
        <input
          v-model="replacePattern"
          type="text"
          class="replace-input mono"
          placeholder="例如: [$1]"
        />
      </div>
      <CodeEditor
        :model-value="replacedText"
        label="替换预览输出"
        readonly
        :rows="4"
      />
    </div>
  </div>
</template>

<style scoped>
.regex-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.pattern-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.pattern-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.regex-slash {
  font-family: ui-monospace, monospace;
  font-size: 18px;
  font-weight: 700;
  color: var(--color-ink-muted);
}

.pattern-input {
  flex: 1;
  padding: 8px 10px;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 14px;
  font-weight: 600;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-ink);
  outline: none;
}

.pattern-input:focus {
  border-color: var(--color-brand);
  background: var(--color-surface);
}

.flags-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.flag-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  user-select: none;
  transition: all 0.15s ease;
}

.flag-chip input {
  display: none;
}

.flag-chip.active {
  background: color-mix(in srgb, var(--color-brand) 12%, var(--color-surface));
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.error-banner {
  padding: 6px 10px;
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 30%, transparent);
  color: var(--color-danger);
  font-size: 12px;
  border-radius: 4px;
}

.matches-card {
  padding: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.matches-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.matches-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.matches-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 260px;
  overflow-y: auto;
}

.match-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 10px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 4px;
}

.match-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.match-tag {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-ink-muted);
}

.match-val.mono {
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-brand);
}

.groups-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
}

.group-tag.mono {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  padding: 1px 6px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 3px;
  color: var(--color-ink);
}

.no-matches {
  font-size: 12px;
  color: var(--color-ink-muted);
  font-style: italic;
  padding: 8px 0;
}

.replace-card {
  padding: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.replace-head {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.replace-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.replace-label {
  font-size: 12px;
  color: var(--color-ink-muted);
}

.replace-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 13px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-ink);
  outline: none;
}
</style>
