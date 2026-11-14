<script setup lang="ts">
import { ref } from 'vue';
import { copyText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy, RefreshCw } from '@lucide/vue';

const count = ref<number>(5);
const useHyphens = ref<boolean>(true);
const uppercase = ref<boolean>(false);
const useBraces = ref<boolean>(false);
const generatedUuids = ref<string[]>([]);

const generateSingleUuid = (): string => {
  let uuid = '';
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    uuid = crypto.randomUUID();
  } else {
    // Fallback RFC4122 v4
    uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  if (!useHyphens.value) {
    uuid = uuid.replace(/-/g, '');
  }
  if (uppercase.value) {
    uuid = uuid.toUpperCase();
  }
  if (useBraces.value) {
    uuid = `{${uuid}}`;
  }
  return uuid;
};

const generateBatch = () => {
  const n = Math.max(1, Math.min(100, count.value || 1));
  const list: string[] = [];
  for (let i = 0; i < n; i++) {
    list.push(generateSingleUuid());
  }
  generatedUuids.value = list;
};

const copyAll = async () => {
  if (generatedUuids.value.length === 0) return;
  const ok = await copyText(generatedUuids.value.join('\n'));
  if (ok) notify(`已复制全部 ${generatedUuids.value.length} 个 UUID`, 'success');
};

const copyOne = async (val: string) => {
  const ok = await copyText(val);
  if (ok) notify('已复制: ' + val, 'success');
};

generateBatch();
</script>

<template>
  <div class="uuid-container">
    <div class="options-bar">
      <div class="option-item">
        <label class="opt-label">生成数量:</label>
        <input
          v-model.number="count"
          type="number"
          min="1"
          max="100"
          class="num-input"
          @change="generateBatch"
        />
      </div>

      <label class="checkbox-label">
        <input
          v-model="useHyphens"
          type="checkbox"
          @change="generateBatch"
        />
        <span>连字符 (-)</span>
      </label>

      <label class="checkbox-label">
        <input
          v-model="uppercase"
          type="checkbox"
          @change="generateBatch"
        />
        <span>大写字母</span>
      </label>

      <label class="checkbox-label">
        <input
          v-model="useBraces"
          type="checkbox"
          @change="generateBatch"
        />
        <span>大括号 ({...})</span>
      </label>

      <div class="actions">
        <button class="tb-btn tb-btn-primary" @click="generateBatch">
          <RefreshCw :size="13" />
          <span>重新生成</span>
        </button>
        <button class="tb-btn" @click="copyAll">
          <Copy :size="13" />
          <span>复制全部</span>
        </button>
      </div>
    </div>

    <!-- 结果列表 -->
    <div class="results-box">
      <div v-for="(uuid, idx) in generatedUuids" :key="idx" class="uuid-row">
        <span class="uuid-index">#{{ idx + 1 }}</span>
        <span class="uuid-text">{{ uuid }}</span>
        <button class="copy-icon-btn" title="复制" @click="copyOne(uuid)">
          <Copy :size="13" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.uuid-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.options-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding: 10px 14px;
  background: var(--color-surface-2, var(--color-surface));
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.opt-label {
  font-size: 12px;
  color: var(--color-ink-muted);
}

.num-input {
  width: 60px;
  padding: 3px 6px;
  font-size: 12px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--color-ink);
  cursor: pointer;
}

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

.results-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 480px;
  overflow-y: auto;
}

.uuid-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 5px;
  transition: border-color 0.15s ease;
}

.uuid-row:hover {
  border-color: var(--color-brand);
}

.uuid-index {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-ink-muted);
  width: 32px;
}

.uuid-text {
  flex: 1;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 13px;
  color: var(--color-ink);
}

.copy-icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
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
</style>
