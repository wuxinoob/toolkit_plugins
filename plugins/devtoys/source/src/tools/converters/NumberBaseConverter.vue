<script setup lang="ts">
import { ref } from 'vue';
import { copyText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { Copy } from '@lucide/vue';

const binVal = ref('101010');
const octVal = ref('52');
const decVal = ref('42');
const hexVal = ref('2A');
const errorMsg = ref('');
const formatSpacing = ref(true);

const updateFromDecimal = (val: string) => {
  errorMsg.value = '';
  const cleaned = val.replace(/\s+/g, '');
  if (!cleaned) {
    binVal.value = '';
    octVal.value = '';
    decVal.value = '';
    hexVal.value = '';
    return;
  }
  try {
    const num = BigInt(cleaned);
    decVal.value = cleaned;
    binVal.value = num.toString(2);
    octVal.value = num.toString(8);
    hexVal.value = num.toString(16).toUpperCase();
  } catch {
    errorMsg.value = '十进制数值非法';
  }
};

const updateFromHex = (val: string) => {
  errorMsg.value = '';
  const cleaned = val.replace(/^0x/i, '').replace(/\s+/g, '');
  if (!cleaned) {
    updateFromDecimal('');
    return;
  }
  try {
    const num = BigInt('0x' + cleaned);
    hexVal.value = cleaned.toUpperCase();
    decVal.value = num.toString(10);
    binVal.value = num.toString(2);
    octVal.value = num.toString(8);
  } catch {
    errorMsg.value = '十六进制数值非法';
  }
};

const updateFromBinary = (val: string) => {
  errorMsg.value = '';
  const cleaned = val.replace(/^0b/i, '').replace(/\s+/g, '');
  if (!cleaned) {
    updateFromDecimal('');
    return;
  }
  try {
    const num = BigInt('0b' + cleaned);
    binVal.value = cleaned;
    decVal.value = num.toString(10);
    octVal.value = num.toString(8);
    hexVal.value = num.toString(16).toUpperCase();
  } catch {
    errorMsg.value = '二进制数值非法';
  }
};

const updateFromOctal = (val: string) => {
  errorMsg.value = '';
  const cleaned = val.replace(/^0o/i, '').replace(/\s+/g, '');
  if (!cleaned) {
    updateFromDecimal('');
    return;
  }
  try {
    const num = BigInt('0o' + cleaned);
    octVal.value = cleaned;
    decVal.value = num.toString(10);
    binVal.value = num.toString(2);
    hexVal.value = num.toString(16).toUpperCase();
  } catch {
    errorMsg.value = '八进制数值非法';
  }
};

const copyField = async (val: string, label: string) => {
  if (!val) return;
  const ok = await copyText(val);
  if (ok) notify(`已复制 ${label}`, 'success');
};
</script>

<template>
  <div class="number-base-container">
    <div v-if="errorMsg" class="error-banner">
      ⚠️ {{ errorMsg }}
    </div>

    <div class="field-card">
      <div class="field-label-row">
        <label class="field-label">十进制 (Decimal - Base 10)</label>
        <button class="copy-btn" @click="copyField(decVal, '十进制')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>
      <input
        :value="decVal"
        type="text"
        class="base-input"
        placeholder="例如: 1024"
        @input="updateFromDecimal(($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="field-card">
      <div class="field-label-row">
        <label class="field-label">十六进制 (Hexadecimal - Base 16)</label>
        <button class="copy-btn" @click="copyField(hexVal, '十六进制')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>
      <input
        :value="hexVal"
        type="text"
        class="base-input"
        placeholder="例如: 3FF"
        @input="updateFromHex(($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="field-card">
      <div class="field-label-row">
        <label class="field-label">二进制 (Binary - Base 2)</label>
        <button class="copy-btn" @click="copyField(binVal, '二进制')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>
      <input
        :value="binVal"
        type="text"
        class="base-input"
        placeholder="例如: 11111111"
        @input="updateFromBinary(($event.target as HTMLInputElement).value)"
      />
    </div>

    <div class="field-card">
      <div class="field-label-row">
        <label class="field-label">八进制 (Octal - Base 8)</label>
        <button class="copy-btn" @click="copyField(octVal, '八进制')">
          <Copy :size="12" />
          <span>复制</span>
        </button>
      </div>
      <input
        :value="octVal"
        type="text"
        class="base-input"
        placeholder="例如: 1777"
        @input="updateFromOctal(($event.target as HTMLInputElement).value)"
      />
    </div>
  </div>
</template>

<style scoped>
.number-base-container {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.error-banner {
  padding: 6px 12px;
  background: color-mix(in srgb, var(--color-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 30%, transparent);
  color: var(--color-danger);
  border-radius: 4px;
  font-size: 12px;
}

.field-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  background: var(--color-surface);
  border: 1px solid var(--color-line);
  border-radius: 6px;
}

.field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field-label {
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

.copy-btn:hover {
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.base-input {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  font-family: ui-monospace, 'Cascadia Code', monospace;
  font-size: 13px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface-2, var(--color-surface));
  color: var(--color-ink);
  outline: none;
}

.base-input:focus {
  background: var(--color-surface);
  border-color: var(--color-brand);
  box-shadow: 0 0 0 1px var(--color-brand);
}
</style>
