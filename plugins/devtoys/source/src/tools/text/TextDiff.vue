<script setup lang="ts">
import { ref, computed } from 'vue';
import CodeEditor from '@/components/CodeEditor.vue';

const oldText = ref('function calculateTotal(items) {\n  let total = 0;\n  for (let i = 0; i < items.length; i++) {\n    total += items[i].price;\n  }\n  return total;\n}');
const newText = ref('function calculateTotal(items = []) {\n  // 使用 reduce 重构以提升可读性\n  return items.reduce((acc, item) => {\n    return acc + (item.price || 0);\n  }, 0);\n}');

interface DiffLine {
  type: 'added' | 'deleted' | 'same';
  oldLineNum?: number;
  newLineNum?: number;
  text: string;
}

// 基于最长公共子序列 (LCS) 的行级 Diff
const diffResult = computed(() => {
  const oldLines = oldText.value.split('\n');
  const newLines = newText.value.split('\n');

  const m = oldLines.length;
  const n = newLines.length;

  // 简易 LCS 动态规划矩阵
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (oldLines[i] === newLines[j]) {
        dp[i + 1][j + 1] = dp[i][j] + 1;
      } else {
        dp[i + 1][j + 1] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  // 回溯构建结果
  let i = m;
  let j = n;
  const result: DiffLine[] = [];

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      result.unshift({
        type: 'same',
        oldLineNum: i,
        newLineNum: j,
        text: oldLines[i - 1]
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.unshift({
        type: 'added',
        newLineNum: j,
        text: newLines[j - 1]
      });
      j--;
    } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
      result.unshift({
        type: 'deleted',
        oldLineNum: i,
        text: oldLines[i - 1]
      });
      i--;
    }
  }

  let added = 0;
  let deleted = 0;
  let same = 0;
  for (const line of result) {
    if (line.type === 'added') added++;
    else if (line.type === 'deleted') deleted++;
    else same++;
  }

  return {
    lines: result,
    stats: { added, deleted, same }
  };
});
</script>

<template>
  <div class="diff-container">
    <div class="inputs-grid">
      <CodeEditor
        v-model="oldText"
        label="原始文本 (Original)"
        placeholder="在此输入旧文本..."
        :rows="8"
      />
      <CodeEditor
        v-model="newText"
        label="修改后文本 (Modified)"
        placeholder="在此输入新文本..."
        :rows="8"
      />
    </div>

    <!-- 差异高亮与比对结果 -->
    <div class="diff-viewer">
      <div class="viewer-header">
        <span class="viewer-title">差异对比结果</span>
        <div class="diff-stats">
          <span class="stat-badge add">+{{ diffResult.stats.added }} 新增</span>
          <span class="stat-badge del">-{{ diffResult.stats.deleted }} 删除</span>
          <span class="stat-badge same">{{ diffResult.stats.same }} 保持相同</span>
        </div>
      </div>

      <div class="diff-table">
        <div
          v-for="(line, idx) in diffResult.lines"
          :key="idx"
          class="diff-row"
          :class="`diff-${line.type}`"
        >
          <span class="num-col">{{ line.oldLineNum ?? '' }}</span>
          <span class="num-col">{{ line.newLineNum ?? '' }}</span>
          <span class="symbol-col">
            {{ line.type === 'added' ? '+' : line.type === 'deleted' ? '-' : ' ' }}
          </span>
          <span class="content-col">{{ line.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.diff-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.inputs-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 768px) {
  .inputs-grid {
    grid-template-columns: 1fr;
  }
}

.diff-viewer {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  overflow: hidden;
}

.viewer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border-bottom: 1px solid var(--color-line);
}

.viewer-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.diff-stats {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-badge {
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 600;
}

.stat-badge.add {
  background: color-mix(in srgb, var(--color-success) 15%, transparent);
  color: var(--color-success);
}

.stat-badge.del {
  background: color-mix(in srgb, var(--color-danger) 15%, transparent);
  color: var(--color-danger);
}

.stat-badge.same {
  background: var(--color-surface-hover, var(--color-surface-2));
  color: var(--color-ink-muted);
}

.diff-table {
  max-height: 420px;
  overflow-y: auto;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 12.5px;
  line-height: 1.5;
}

.diff-row {
  display: flex;
  align-items: baseline;
  padding: 1px 4px;
  white-space: pre-wrap;
  word-break: break-all;
}

.num-col {
  width: 32px;
  text-align: right;
  padding-right: 6px;
  color: var(--color-ink-muted);
  user-select: none;
  font-size: 11px;
  flex-shrink: 0;
}

.symbol-col {
  width: 18px;
  text-align: center;
  font-weight: 700;
  user-select: none;
  flex-shrink: 0;
}

.content-col {
  flex: 1;
}

.diff-same {
  background: transparent;
  color: var(--color-ink);
}

.diff-added {
  background: color-mix(in srgb, var(--color-success) 12%, transparent);
  color: var(--color-success);
}
.diff-added .symbol-col {
  color: var(--color-success);
}

.diff-deleted {
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  color: var(--color-danger);
}
.diff-deleted .symbol-col {
  color: var(--color-danger);
}
</style>
