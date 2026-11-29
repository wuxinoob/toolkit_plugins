<script setup lang="ts">
import { ref, computed } from 'vue';
import { copyText, usePendingPayload } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy, Calendar, Clock } from '@lucide/vue';

const cronExpr = ref('*/15 0 1,15 * 1-5');

usePendingPayload('cron-parser', (payload) => {
  if (payload.text) {
    cronExpr.value = payload.text;
  }
});

const templates = [
  { label: '每分钟', expr: '* * * * *' },
  { label: '每 5 分钟', expr: '*/5 * * * *' },
  { label: '每小时整点', expr: '0 * * * *' },
  { label: '每天午夜 00:00', expr: '0 0 * * *' },
  { label: '工作日早 9 点', expr: '0 9 * * 1-5' },
  { label: '每周一凌晨 3 点', expr: '0 3 * * 1' },
  { label: '每月 1 日 0 点', expr: '0 0 1 * *' },
];

const parseSegment = (val: string, name: string) => {
  if (val === '*') return `每${name}`;
  if (val.startsWith('*/')) return `每隔 ${val.slice(2)} ${name}`;
  if (val.includes(',')) return `在第 ${val} ${name}`;
  if (val.includes('-')) return `在第 ${val} ${name} 区间`;
  return `在第 ${val} ${name}`;
};

const explanation = computed(() => {
  const parts = cronExpr.value.trim().split(/\s+/);
  if (parts.length < 5 || parts.length > 6) {
    return { valid: false, message: '无效的 Cron 表达式（必须为 5 或 6 段以空格分隔）' };
  }

  const offset = parts.length === 6 ? 1 : 0;
  const min = parts[offset];
  const hour = parts[offset + 1];
  const dom = parts[offset + 2];
  const mon = parts[offset + 3];
  const dow = parts[offset + 4];

  const desc = [
    parseSegment(min, '分钟'),
    parseSegment(hour, '小时'),
    parseSegment(dom, '日'),
    parseSegment(mon, '月'),
    parseSegment(dow, '星期')
  ].join('，');

  return {
    valid: true,
    message: `表达式释义：${desc}`
  };
});

// 计算未来简单的 5 个触发模拟点（基于当前时间递增测试）
const nextRuns = computed(() => {
  if (!explanation.value.valid) return [];
  const results: string[] = [];
  const now = new Date();
  let candidate = new Date(now.getTime() + 60000);
  candidate.setSeconds(0, 0);

  const parts = cronExpr.value.trim().split(/\s+/);
  const offset = parts.length === 6 ? 1 : 0;
  const minPart = parts[offset];
  const hourPart = parts[offset + 1];

  let safetyCounter = 0;
  while (results.length < 5 && safetyCounter < 10000) {
    safetyCounter++;
    const m = candidate.getMinutes();
    const h = candidate.getHours();

    let matchMin = false;
    if (minPart === '*') matchMin = true;
    else if (minPart.startsWith('*/')) matchMin = m % Number(minPart.slice(2)) === 0;
    else if (minPart.split(',').map(Number).includes(m)) matchMin = true;

    let matchHour = false;
    if (hourPart === '*') matchHour = true;
    else if (hourPart.startsWith('*/')) matchHour = h % Number(hourPart.slice(2)) === 0;
    else if (hourPart.split(',').map(Number).includes(h)) matchHour = true;

    if (matchMin && matchHour) {
      results.push(candidate.toLocaleString('zh-CN', { hour12: false }));
    }
    candidate = new Date(candidate.getTime() + 60000);
  }

  return results;
});

const applyTemplate = (expr: string) => {
  cronExpr.value = expr;
};

const copyExpr = async () => {
  const ok = await copyText(cronExpr.value);
  if (ok) notify('已复制 Cron 表达式', 'success');
};
</script>

<template>
  <div class="cron-container">
    <!-- 模板速查 -->
    <div class="template-bar">
      <span class="tpl-label">常用模板预设:</span>
      <button
        v-for="t in templates"
        :key="t.label"
        class="tpl-btn"
        @click="applyTemplate(t.expr)"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- 输入区 -->
    <div class="input-card">
      <div class="card-header">
        <label class="card-title">Cron 表达式</label>
        <button class="copy-btn" @click="copyExpr">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>

      <input
        v-model="cronExpr"
        type="text"
        class="cron-input"
        placeholder="例如: */5 * * * *"
      />

      <div class="cron-field-guide">
        <span>┌─── 分钟 (0 - 59)</span><br />
        <span>│ ┌─── 小时 (0 - 23)</span><br />
        <span>│ │ ┌─── 每月第几天 (1 - 31)</span><br />
        <span>│ │ │ ┌─── 月份 (1 - 12)</span><br />
        <span>│ │ │ │ ┌─── 星期几 (0 - 6，0为周日)</span><br />
        <span>* * * * *</span>
      </div>
    </div>

    <!-- 语义解释 -->
    <div class="desc-card" :class="{ error: !explanation.valid }">
      <div class="desc-icon">
        <Clock :size="16" />
      </div>
      <div class="desc-text">
        {{ explanation.message }}
      </div>
    </div>

    <!-- 未来运行时间推演 -->
    <div v-if="explanation.valid && nextRuns.length > 0" class="runs-card">
      <div class="runs-header">
        <Calendar :size="14" />
        <span>预估后续 5 次触发时间点</span>
      </div>
      <div class="runs-list">
        <div v-for="(run, idx) in nextRuns" :key="idx" class="run-item">
          <span class="run-idx">#{{ idx + 1 }}</span>
          <span class="run-time">{{ run }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cron-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.template-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.tpl-label {
  font-size: 12px;
  color: var(--color-ink-muted);
  margin-right: 4px;
}

.tpl-btn {
  padding: 3px 8px;
  font-size: 11.5px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
}

.tpl-btn:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.input-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.copy-btn {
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

.cron-input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 2px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-brand);
  outline: none;
}

.cron-input:focus {
  border-color: var(--color-brand);
  box-shadow: 0 0 0 1px var(--color-brand);
}

.cron-field-guide {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  line-height: 1.5;
  color: var(--color-ink-muted);
  background: var(--color-surface-2, var(--color-surface));
  padding: 8px 12px;
  border-radius: 4px;
}

.desc-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--color-brand) 8%, var(--color-surface));
  border: 1px solid color-mix(in srgb, var(--color-brand) 25%, transparent);
}

.desc-card.error {
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  border-color: color-mix(in srgb, var(--color-danger) 30%, transparent);
  color: var(--color-danger);
}

.desc-icon {
  color: var(--color-brand);
  margin-top: 1px;
}

.desc-text {
  font-size: 13px;
  line-height: 1.5;
  font-weight: 500;
  color: var(--color-ink);
}

.runs-card {
  padding: 12px 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.runs-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-ink);
}

.runs-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.run-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 8px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 4px;
  font-size: 12px;
}

.run-idx {
  color: var(--color-ink-muted);
  font-weight: 600;
  width: 24px;
}

.run-time {
  font-family: ui-monospace, monospace;
  color: var(--color-ink);
}
</style>
