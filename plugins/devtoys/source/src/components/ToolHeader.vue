<script setup lang="ts">
import { Star } from '@lucide/vue';
import { pickText } from '@/services/i18n';

defineProps<{
  title: string;
  description: string;
  isFavorite: boolean;
}>();

defineEmits<{
  (e: 'toggleFavorite'): void;
}>();
</script>

<template>
  <div class="tool-header">
    <div class="tool-title-row">
      <h2 class="tool-title">{{ title }}</h2>
      <button
        class="fav-btn"
        :class="{ active: isFavorite }"
        :title="isFavorite ? pickText('取消收藏', 'Remove Favorite') : pickText('收藏此工具', 'Add Favorite')"
        @click="$emit('toggleFavorite')"
      >
        <Star :size="16" :fill="isFavorite ? 'currentColor' : 'none'" />
      </button>
    </div>
    <p class="tool-description">{{ description }}</p>
  </div>
</template>

<style scoped>
.tool-header {
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-line);
}

.tool-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tool-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--color-ink);
  letter-spacing: -0.2px;
}

.fav-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.fav-btn:hover {
  background: var(--color-surface-2);
  color: var(--color-warn, #f59e0b);
}

.fav-btn.active {
  color: var(--color-warn, #f59e0b);
}

.tool-description {
  margin: 4px 0 0 0;
  font-size: 12.5px;
  color: var(--color-ink-muted);
  line-height: 1.4;
}
</style>
