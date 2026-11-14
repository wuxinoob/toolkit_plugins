<script setup lang="ts">
import { ref, computed } from 'vue';
import { copyText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy, RefreshCw, ShieldCheck } from '@lucide/vue';

const length = ref<number>(16);
const count = ref<number>(5);
const includeUpper = ref<boolean>(true);
const includeLower = ref<boolean>(true);
const includeDigits = ref<boolean>(true);
const includeSymbols = ref<boolean>(true);
const excludeAmbiguous = ref<boolean>(true);

const generatedPasswords = ref<string[]>([]);

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const AMBIGUOUS = '0O1lI|';

const charset = computed(() => {
  let chars = '';
  if (includeUpper.value) chars += UPPER;
  if (includeLower.value) chars += LOWER;
  if (includeDigits.value) chars += DIGITS;
  if (includeSymbols.value) chars += SYMBOLS;

  if (excludeAmbiguous.value) {
    for (const amb of AMBIGUOUS) {
      chars = chars.split(amb).join('');
    }
  }
  return chars;
});

// 计算密码熵 (Entropy = L * log2(N))
const entropy = computed(() => {
  const pool = charset.value.length;
  if (pool <= 0 || length.value <= 0) return 0;
  return Math.round(length.value * (Math.log(pool) / Math.log(2)));
});

const strengthLabel = computed(() => {
  const ent = entropy.value;
  if (ent < 36) return { text: '极弱 (Very Weak)', color: 'var(--color-danger)', percent: 25 };
  if (ent < 60) return { text: '中等 (Moderate)', color: 'var(--color-warn)', percent: 55 };
  if (ent < 80) return { text: '良好 (Strong)', color: 'var(--color-success)', percent: 80 };
  return { text: '极强 (Very Strong)', color: 'var(--color-success)', percent: 100 };
});

const generateSingle = (): string => {
  const pool = charset.value;
  if (!pool) return '';
  const arr = new Uint32Array(length.value);
  crypto.getRandomValues(arr);
  let res = '';
  for (let i = 0; i < length.value; i++) {
    res += pool[arr[i] % pool.length];
  }
  return res;
};

const generateBatch = () => {
  const n = Math.max(1, Math.min(20, count.value || 1));
  const list: string[] = [];
  for (let i = 0; i < n; i++) {
    list.push(generateSingle());
  }
  generatedPasswords.value = list;
};

const copyOne = async (pwd: string) => {
  const ok = await copyText(pwd);
  if (ok) notify('密码已复制', 'success');
};

const copyAll = async () => {
  if (generatedPasswords.value.length === 0) return;
  const ok = await copyText(generatedPasswords.value.join('\n'));
  if (ok) notify(`已复制全部 ${generatedPasswords.value.length} 个密码`, 'success');
};

generateBatch();
</script>

<template>
  <div class="password-container">
    <!-- 配置区 -->
    <div class="config-card">
      <div class="slider-row">
        <label class="slider-label">密码长度: <b>{{ length }}</b> 位</label>
        <input
          v-model.number="length"
          type="range"
          min="4"
          max="64"
          class="range-slider"
          @input="generateBatch"
        />
      </div>

      <div class="options-grid">
        <label class="checkbox-label">
          <input v-model="includeUpper" type="checkbox" @change="generateBatch" />
          <span>大写字母 (A-Z)</span>
        </label>
        <label class="checkbox-label">
          <input v-model="includeLower" type="checkbox" @change="generateBatch" />
          <span>小写字母 (a-z)</span>
        </label>
        <label class="checkbox-label">
          <input v-model="includeDigits" type="checkbox" @change="generateBatch" />
          <span>数字 (0-9)</span>
        </label>
        <label class="checkbox-label">
          <input v-model="includeSymbols" type="checkbox" @change="generateBatch" />
          <span>特殊符号 (!@#$...)</span>
        </label>
        <label class="checkbox-label">
          <input v-model="excludeAmbiguous" type="checkbox" @change="generateBatch" />
          <span>排除歧义字符 (0, O, 1, l, I)</span>
        </label>
      </div>

      <!-- 强度评分条 -->
      <div class="strength-card">
        <div class="strength-info">
          <div class="strength-left">
            <ShieldCheck :size="15" :color="strengthLabel.color" />
            <span class="strength-text">密码强度：{{ strengthLabel.text }} (信息熵 ≈ {{ entropy }} bits)</span>
          </div>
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
        <div class="strength-bar-bg">
          <div
            class="strength-bar-fill"
            :style="{ width: strengthLabel.percent + '%', background: strengthLabel.color }"
          />
        </div>
      </div>
    </div>

    <!-- 结果列表 -->
    <div class="results-box">
      <div v-for="(pwd, idx) in generatedPasswords" :key="idx" class="password-row">
        <span class="pwd-idx">#{{ idx + 1 }}</span>
        <span class="pwd-text mono">{{ pwd }}</span>
        <button class="copy-icon-btn" title="复制" @click="copyOne(pwd)">
          <Copy :size="13" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.password-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.config-card {
  padding: 14px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.slider-label {
  font-size: 13px;
  color: var(--color-ink);
  min-width: 130px;
}

.range-slider {
  flex: 1;
  accent-color: var(--color-brand);
  cursor: pointer;
}

.options-grid {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--color-ink);
  cursor: pointer;
}

.strength-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  background: var(--color-surface-2, var(--color-surface));
  border-radius: 6px;
}

.strength-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.strength-left {
  display: flex;
  align-items: center;
  gap: 6px;
}

.strength-text {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-ink);
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.strength-bar-bg {
  height: 6px;
  border-radius: 999px;
  background: var(--color-line);
  overflow: hidden;
}

.strength-bar-fill {
  height: 100%;
  transition: width 0.3s ease, background 0.3s ease;
}

.results-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.password-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 5px;
  transition: border-color 0.15s ease;
}

.password-row:hover {
  border-color: var(--color-brand);
}

.pwd-idx {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-ink-muted);
  width: 32px;
}

.pwd-text.mono {
  flex: 1;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 13.5px;
  letter-spacing: 0.5px;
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
