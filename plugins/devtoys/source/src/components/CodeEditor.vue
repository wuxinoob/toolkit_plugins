<script setup lang="ts">
import { computed } from 'vue';
import { copyText, readText } from '@/services/clipboard';
import { notify } from '@/services/notify';
import { fsService } from '@/services/fs';
import { pickText } from '@/services/i18n';
import { Copy, Trash2, ClipboardPaste, FolderOpen, Save } from '@lucide/vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    label?: string;
    placeholder?: string;
    readonly?: boolean;
    rows?: number;
    error?: string;
  }>(),
  {
    label: '',
    placeholder: '请输入或粘贴文本...',
    readonly: false,
    rows: 10,
    error: ''
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const canUseFs = computed(() => fsService.hasHostFs());

const lineCount = computed(() => {
  if (!props.modelValue) return 1;
  return props.modelValue.split('\n').length;
});

const charCount = computed(() => {
  return props.modelValue?.length ?? 0;
});

const handleCopy = async () => {
  if (!props.modelValue) {
    notify(pickText('内容为空，无可复制项', 'Nothing to copy'), 'warning');
    return;
  }
  const ok = await copyText(props.modelValue);
  if (ok) {
    notify(pickText('已复制到剪贴板', 'Copied to clipboard'), 'success');
  } else {
    notify(pickText('复制失败', 'Copy failed'), 'error');
  }
};

const handlePaste = async () => {
  const text = await readText();
  if (text !== null) {
    emit('update:modelValue', text);
    notify(pickText('已从剪贴板粘贴', 'Pasted from clipboard'), 'success');
  } else {
    notify(pickText('未读取到剪贴板文本', 'No text found in clipboard'), 'warning');
  }
};

const handleOpenFile = async () => {
  try {
    const res = await fsService.openText(pickText('打开文本文件', 'Open Text File'));
    if (!res) return;
    emit('update:modelValue', res.text);
    notify(pickText(`已载入文件 (${res.text.length} 字符)`, `Loaded file (${res.text.length} chars)`), 'success');
  } catch (e: any) {
    notify(pickText('打开文件失败: ', 'Open file failed: ') + (e?.message || e), 'error');
  }
};

const handleSaveFile = async () => {
  if (!props.modelValue) {
    notify(pickText('内容为空，无法保存', 'Nothing to save'), 'warning');
    return;
  }
  try {
    const path = await fsService.writeText(
      pickText('保存文本文件', 'Save Text File'),
      'devtoys-output.txt',
      props.modelValue,
    );
    if (!path) return;
    notify(pickText('已保存到: ', 'Saved to: ') + path, 'success');
  } catch (e: any) {
    notify(pickText('保存文件失败: ', 'Save file failed: ') + (e?.message || e), 'error');
  }
};

const handleClear = () => {
  emit('update:modelValue', '');
};
</script>

<template>
  <div class="code-editor-box">
    <div class="editor-header">
      <span class="editor-label">{{ label }}</span>
      <div class="editor-actions">
        <span class="editor-stat">{{ lineCount }} {{ pickText('行', 'lines') }} · {{ charCount }} {{ pickText('字符', 'chars') }}</span>
        <button
          v-if="!readonly && canUseFs"
          class="action-btn"
          :title="pickText('从本地文件打开', 'Open local file')"
          @click="handleOpenFile"
        >
          <FolderOpen :size="13" />
          <span>{{ pickText('打开', 'Open') }}</span>
        </button>
        <button
          v-if="canUseFs && modelValue"
          class="action-btn"
          :title="pickText('保存到本地文件', 'Save to file')"
          @click="handleSaveFile"
        >
          <Save :size="13" />
          <span>{{ pickText('保存', 'Save') }}</span>
        </button>
        <button
          v-if="!readonly"
          class="action-btn"
          :title="pickText('从剪贴板粘贴', 'Paste from clipboard')"
          @click="handlePaste"
        >
          <ClipboardPaste :size="13" />
          <span>{{ pickText('粘贴', 'Paste') }}</span>
        </button>
        <button
          class="action-btn"
          :title="pickText('复制到剪贴板', 'Copy to clipboard')"
          @click="handleCopy"
        >
          <Copy :size="13" />
          <span>{{ pickText('复制', 'Copy') }}</span>
        </button>
        <button
          v-if="!readonly && modelValue"
          class="action-btn danger"
          :title="pickText('清空', 'Clear')"
          @click="handleClear"
        >
          <Trash2 :size="13" />
          <span>{{ pickText('清空', 'Clear') }}</span>
        </button>
      </div>
    </div>

    <div class="textarea-wrapper" :class="{ 'has-error': !!error }">
      <textarea
        :value="modelValue"
        :placeholder="placeholder"
        :readonly="readonly"
        :rows="rows"
        class="code-textarea"
        spellcheck="false"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      />
    </div>

    <div v-if="error" class="error-banner">
      ⚠️ {{ error }}
    </div>
  </div>
</template>

<style scoped>
.code-editor-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2px;
}

.editor-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.editor-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.editor-stat {
  font-size: 11px;
  color: var(--color-ink-muted);
  font-family: ui-monospace, monospace;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  font-size: 11.5px;
  border-radius: 4px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-surface);
  color: var(--color-ink);
  cursor: pointer;
  transition: all 0.15s ease;
}

.action-btn:hover {
  background: var(--color-surface-2);
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.action-btn.danger:hover {
  color: var(--color-danger);
  border-color: var(--color-danger);
}

.textarea-wrapper {
  position: relative;
  border-radius: 6px;
  border: 1px solid var(--color-input);
  background: var(--color-canvas);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.textarea-wrapper:focus-within {
  border-color: var(--color-brand);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-brand) 25%, transparent);
}

.textarea-wrapper.has-error {
  border-color: var(--color-danger);
}

.code-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: none;
  background: transparent;
  color: var(--color-ink);
  font-family: ui-monospace, 'Cascadia Code', 'Fira Code', Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.5;
  resize: vertical;
  outline: none;
  tab-size: 2;
  white-space: pre;
}

.error-banner {
  padding: 6px 10px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--color-danger) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--color-danger) 30%, transparent);
  color: var(--color-danger);
  font-size: 12px;
  line-height: 1.4;
  word-break: break-word;
}
</style>
