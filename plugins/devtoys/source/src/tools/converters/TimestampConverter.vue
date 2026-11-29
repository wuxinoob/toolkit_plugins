<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { copyText, usePendingPayload } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy, RefreshCw } from '@lucide/vue';

const nowMs = ref(Date.now());
let timer: any = null;

onMounted(() => {
  timer = setInterval(() => {
    nowMs.value = Date.now();
  }, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
});

// Timestamp -> Date
const inputTs = ref<string>(String(Math.floor(Date.now() / 1000)));
const tsUnit = ref<'s' | 'ms'>('s');

usePendingPayload('timestamp', (payload) => {
  if (payload.text) {
    const clean = payload.text.trim();
    inputTs.value = clean;
    tsUnit.value = clean.length >= 13 ? 'ms' : 's';
  }
});

const padZero = (n: number) => String(n).padStart(2, '0');
const formatDate = (d: Date) => {
  if (isNaN(d.getTime())) return '无效日期';
  const y = d.getFullYear();
  const m = padZero(d.getMonth() + 1);
  const day = padZero(d.getDate());
  const h = padZero(d.getHours());
  const min = padZero(d.getMinutes());
  const s = padZero(d.getSeconds());
  return `${y}-${m}-${day} ${h}:${min}:${s}`;
};

const getRelativeTime = (targetMs: number) => {
  const diffSec = Math.floor((Date.now() - targetMs) / 1000);
  if (Math.abs(diffSec) < 5) return '刚刚';
  if (diffSec > 0) {
    if (diffSec < 60) return `${diffSec} 秒前`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
    return `${Math.floor(diffSec / 86400)} 天前`;
  } else {
    const abs = Math.abs(diffSec);
    if (abs < 60) return `${abs} 秒后`;
    if (abs < 3600) return `${Math.floor(abs / 60)} 分钟后`;
    if (abs < 86400) return `${Math.floor(abs / 3600)} 小时后`;
    return `${Math.floor(abs / 86400)} 天后`;
  }
};

const parsedDate = () => {
  const num = Number(inputTs.value.trim());
  if (isNaN(num)) return null;
  const ms = tsUnit.value === 's' ? num * 1000 : num;
  const d = new Date(ms);
  if (isNaN(d.getTime())) return null;
  return {
    local: formatDate(d),
    utc: d.toUTCString(),
    iso: d.toISOString(),
    relative: getRelativeTime(ms)
  };
};

// Date -> Timestamp
const inputDateStr = ref<string>(new Date().toISOString().slice(0, 19));
const parsedTsFromDate = () => {
  const d = new Date(inputDateStr.value);
  if (isNaN(d.getTime())) return null;
  const ms = d.getTime();
  return {
    s: Math.floor(ms / 1000),
    ms: ms
  };
};

const copyValue = async (val: string | number) => {
  const ok = await copyText(String(val));
  if (ok) notify('已复制: ' + val, 'success');
};

const fillNow = () => {
  inputTs.value = tsUnit.value === 's' ? String(Math.floor(Date.now() / 1000)) : String(Date.now());
};
</script>

<template>
  <div class="timestamp-container">
    <!-- 实时当前时间戳面板 -->
    <div class="now-card">
      <div class="now-left">
        <span class="now-label">当前实时时间戳:</span>
        <span class="now-value">{{ Math.floor(nowMs / 1000) }} (秒) / {{ nowMs }} (毫秒)</span>
      </div>
      <div class="now-actions">
        <button class="action-pill" @click="copyValue(Math.floor(nowMs / 1000))">
          <Copy :size="12" />
          <span>复制秒级</span>
        </button>
        <button class="action-pill" @click="copyValue(nowMs)">
          <Copy :size="12" />
          <span>复制毫秒级</span>
        </button>
      </div>
    </div>

    <!-- 模块一：时间戳转日期 -->
    <div class="tool-section">
      <div class="section-head">
        <h3 class="section-title">时间戳 ➔ 日期时间</h3>
        <button class="mini-btn" @click="fillNow">
          <RefreshCw :size="12" />
          <span>填入当前时间</span>
        </button>
      </div>

      <div class="input-row">
        <input
          v-model="inputTs"
          type="text"
          class="text-input"
          placeholder="例如: 1714567890"
        />
        <select v-model="tsUnit" class="select-input">
          <option value="s">秒 (10位)</option>
          <option value="ms">毫秒 (13位)</option>
        </select>
      </div>

      <div v-if="parsedDate()" class="results-table">
        <div class="result-row">
          <span class="res-key">本地时间 (Local):</span>
          <span class="res-val mono">{{ parsedDate()?.local }}</span>
          <button class="copy-icon-btn" @click="copyValue(parsedDate()?.local || '')">
            <Copy :size="13" />
          </button>
        </div>
        <div class="result-row">
          <span class="res-key">ISO 8601:</span>
          <span class="res-val mono">{{ parsedDate()?.iso }}</span>
          <button class="copy-icon-btn" @click="copyValue(parsedDate()?.iso || '')">
            <Copy :size="13" />
          </button>
        </div>
        <div class="result-row">
          <span class="res-key">UTC 协调世界时:</span>
          <span class="res-val mono">{{ parsedDate()?.utc }}</span>
          <button class="copy-icon-btn" @click="copyValue(parsedDate()?.utc || '')">
            <Copy :size="13" />
          </button>
        </div>
        <div class="result-row">
          <span class="res-key">相对时间:</span>
          <span class="res-val tag">{{ parsedDate()?.relative }}</span>
        </div>
      </div>
      <div v-else class="error-text">⚠️ 请输入有效的时间戳数字</div>
    </div>

    <!-- 模块二：日期转时间戳 -->
    <div class="tool-section">
      <h3 class="section-title">日期时间 ➔ 时间戳</h3>
      <div class="input-row">
        <input
          v-model="inputDateStr"
          type="text"
          class="text-input"
          placeholder="格式如: 2026-11-13 17:00:00 或 ISO 字符串"
        />
      </div>

      <div v-if="parsedTsFromDate()" class="results-table">
        <div class="result-row">
          <span class="res-key">秒级时间戳 (10 位):</span>
          <span class="res-val mono">{{ parsedTsFromDate()?.s }}</span>
          <button class="copy-icon-btn" @click="copyValue(parsedTsFromDate()?.s || 0)">
            <Copy :size="13" />
          </button>
        </div>
        <div class="result-row">
          <span class="res-key">毫秒级时间戳 (13 位):</span>
          <span class="res-val mono">{{ parsedTsFromDate()?.ms }}</span>
          <button class="copy-icon-btn" @click="copyValue(parsedTsFromDate()?.ms || 0)">
            <Copy :size="13" />
          </button>
        </div>
      </div>
      <div v-else class="error-text">⚠️ 无法识别该日期格式</div>
    </div>
  </div>
</template>

<style scoped>
.timestamp-container {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.now-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--color-brand) 8%, var(--color-surface));
  border: 1px solid color-mix(in srgb, var(--color-brand) 25%, transparent);
}

.now-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.now-label {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--color-ink-muted);
}

.now-value {
  font-family: ui-monospace, monospace;
  font-size: 13px;
  font-weight: 700;
  color: var(--color-brand);
}

.now-actions {
  display: flex;
  gap: 6px;
}

.action-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  font-size: 11px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
}

.action-pill:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.tool-section {
  padding: 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--color-ink);
}

.mini-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  font-size: 11px;
  border: 1px solid var(--color-line-strong);
  background: transparent;
  color: var(--color-ink);
  border-radius: 4px;
  cursor: pointer;
}

.input-row {
  display: flex;
  gap: 8px;
}

.text-input {
  flex: 1;
  padding: 6px 10px;
  font-size: 13px;
  font-family: ui-monospace, monospace;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  outline: none;
}

.text-input:focus {
  border-color: var(--color-brand);
}

.select-input {
  padding: 6px 10px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  outline: none;
}

.results-table {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 4px;
}

.result-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 4px;
  font-size: 12.5px;
}

.res-key {
  color: var(--color-ink-muted);
  min-width: 140px;
}

.res-val {
  flex: 1;
  color: var(--color-ink);
}

.res-val.mono {
  font-family: ui-monospace, monospace;
}

.res-val.tag {
  color: var(--color-brand);
  font-weight: 500;
}

.copy-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  border-radius: 4px;
}

.copy-icon-btn:hover {
  background: var(--color-surface-hover, var(--color-surface-2));
  color: var(--color-brand);
}

.error-text {
  font-size: 12px;
  color: var(--color-danger);
}
</style>
