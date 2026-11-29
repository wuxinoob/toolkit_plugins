<script setup lang="ts">
import { ref, computed } from 'vue';
import type { ToolMeta, ToolCategory } from '../types';
import { CATEGORIES, TOOLS, getCategoryName, getToolName, getToolDesc } from '../registry';
import { i18nService, pickText } from '../services/i18n';
import {
  Grid, ArrowRightLeft, Code, AlignLeft, Wand2, FileText, Clock,
  Binary, Calendar, Link, FileCode, KeyRound, Braces, Database,
  Fingerprint, Hash, Pilcrow, Lock, GitCompare, FileSearch, Regex,
  Search, Star, X, ChevronRight, History, Sparkles, HelpCircle, QrCode,
  Bell, BellOff
} from '@lucide/vue';

const props = defineProps<{
  activeId: string;
  favorites: string[];
  recents: string[];
  selectedCategory: ToolCategory;
  smartDetectEnabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', toolId: string): void;
  (e: 'update:category', category: ToolCategory): void;
  (e: 'toggleFavorite', toolId: string): void;
  (e: 'triggerDetect'): void;
  (e: 'toggleDetectSetting'): void;
}>();

const iconMap: Record<string, any> = {
  Grid, ArrowRightLeft, Code, AlignLeft, Wand2, FileText, Clock,
  Binary, Calendar, Link, FileCode, KeyRound, Braces, Database,
  Fingerprint, Hash, Pilcrow, Lock, GitCompare, FileSearch, Regex,
  Search, Star, X, ChevronRight, History, Sparkles, HelpCircle, QrCode
};

function getIcon(name: string) {
  return iconMap[name] || HelpCircle;
}

const searchQuery = ref('');

const locale = i18nService.locale;

const filteredTools = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return TOOLS.filter(tool => {
    // 搜索过滤
    if (q) {
      const matchName = tool.name.toLowerCase().includes(q) || (tool.nameEn || '').toLowerCase().includes(q);
      const matchDesc = tool.description.toLowerCase().includes(q) || (tool.descriptionEn || '').toLowerCase().includes(q);
      const matchKw = tool.keywords.some(k => k.toLowerCase().includes(q));
      return matchName || matchDesc || matchKw;
    }
    // 分类过滤
    if (props.selectedCategory === 'all') return true;
    return tool.category === props.selectedCategory;
  });
});

// 收藏夹工具列表
const favoriteTools = computed(() => {
  if (searchQuery.value.trim()) return [];
  return TOOLS.filter(t => props.favorites.includes(t.id));
});

// 常规/其它工具列表（在全部工具视图下若有收藏分组，则自动排除已收藏项，杜绝条目重复出现）
const regularTools = computed(() => {
  if (!searchQuery.value.trim() && props.selectedCategory === 'all' && favoriteTools.value.length > 0) {
    return filteredTools.value.filter(t => !props.favorites.includes(t.id));
  }
  return filteredTools.value;
});

function handleSelect(id: string) {
  emit('select', id);
}

function handleCategoryChange(cat: ToolCategory) {
  emit('update:category', cat);
}

function getCategoryCount(catId: ToolCategory): number {
  if (catId === 'all') return TOOLS.length;
  return TOOLS.filter(t => t.category === catId).length;
}
</script>

<template>
  <aside class="sidebar">
    <!-- 头部搜索栏与剪贴板感知 -->
    <div class="search-box">
      <div class="search-input-wrap">
        <Search class="search-icon" :size="14" />
        <input
          v-model="searchQuery"
          type="text"
          class="search-input"
          :placeholder="pickText('搜索工具 (名称/拼音/关键词)...', 'Search tools (name / keyword)...')"
          spellcheck="false"
        />
        <button
          v-if="searchQuery"
          class="clear-btn"
          :title="pickText('清空搜索', 'Clear search')"
          @click="searchQuery = ''"
        >
          <X :size="13" />
        </button>
      </div>

      <div class="search-actions">
        <button
          class="search-action-btn"
          :title="pickText('立即嗅探并分析系统剪贴板', 'Inspect clipboard now')"
          @click="emit('triggerDetect')"
        >
          <Sparkles :size="13" />
        </button>
        <button
          class="search-action-btn"
          :class="{ active: smartDetectEnabled }"
          :title="smartDetectEnabled ? pickText('剪贴板智能感知：已开启（点击关闭）', 'Smart Clipboard Watch: On (click to disable)') : pickText('剪贴板智能感知：已关闭（点击开启）', 'Smart Clipboard Watch: Off (click to enable)')"
          @click="emit('toggleDetectSetting')"
        >
          <component :is="smartDetectEnabled ? Bell : BellOff" :size="13" />
        </button>
      </div>
    </div>

    <!-- 分类标签过滤器（无搜索时展示） -->
    <div v-if="!searchQuery" class="categories-nav">
      <button
        v-for="cat in CATEGORIES"
        :key="cat.id"
        class="cat-chip"
        :class="{ active: selectedCategory === cat.id }"
        @click="handleCategoryChange(cat.id)"
      >
        <component :is="getIcon(cat.icon)" :size="13" />
        <span class="cat-chip-name">{{ getCategoryName(cat, locale) }}</span>
        <span class="cat-chip-count">{{ getCategoryCount(cat.id) }}</span>
      </button>
    </div>

    <!-- 工具列表区域 -->
    <div class="tool-list-container">
      <!-- 搜索状态提示 -->
      <div v-if="searchQuery" class="list-section-header">
        <span>{{ pickText(`搜索结果 (${filteredTools.length})`, `Search Results (${filteredTools.length})`) }}</span>
      </div>

      <!-- 收藏夹置顶区 (仅在未搜索且全部视图或有收藏时显示) -->
      <template v-if="!searchQuery && favoriteTools.length > 0 && selectedCategory === 'all'">
        <div class="list-section-header">
          <Star :size="13" class="section-star" fill="currentColor" />
          <span>{{ pickText(`我的收藏 (${favoriteTools.length})`, `Favorites (${favoriteTools.length})`) }}</span>
        </div>
        <div class="tool-group">
          <div
            v-for="tool in favoriteTools"
            :key="'fav-' + tool.id"
            class="tool-item"
            :class="{ active: activeId === tool.id }"
            @click="handleSelect(tool.id)"
          >
            <div class="tool-icon-box">
              <component :is="getIcon(tool.icon)" :size="16" />
            </div>
            <div class="tool-info">
              <div class="tool-name">{{ getToolName(tool, locale) }}</div>
              <div class="tool-desc">{{ getToolDesc(tool, locale) }}</div>
            </div>
            <button
              class="star-btn active"
              :title="pickText('取消收藏', 'Remove favorite')"
              @click.stop="$emit('toggleFavorite', tool.id)"
            >
              <Star :size="13" fill="currentColor" />
            </button>
          </div>
        </div>
        <div class="list-divider"></div>
      </template>

      <!-- 当前分类或其它工具分组标题 -->
      <div v-if="!searchQuery && selectedCategory !== 'all'" class="list-section-header">
        <span>{{ getCategoryName(CATEGORIES.find(c => c.id === selectedCategory) || CATEGORIES[0], locale) }} ({{ regularTools.length }})</span>
      </div>
      <div v-else-if="!searchQuery && favoriteTools.length > 0 && regularTools.length > 0" class="list-section-header">
        <span>{{ pickText(`其它工具 (${regularTools.length})`, `Other Tools (${regularTools.length})`) }}</span>
      </div>

      <div v-if="regularTools.length > 0" class="tool-group">
        <div
          v-for="tool in regularTools"
          :key="tool.id"
          class="tool-item"
          :class="{ active: activeId === tool.id }"
          @click="handleSelect(tool.id)"
        >
          <div class="tool-icon-box">
            <component :is="getIcon(tool.icon)" :size="16" />
          </div>
          <div class="tool-info">
            <div class="tool-name">{{ getToolName(tool, locale) }}</div>
            <div class="tool-desc">{{ getToolDesc(tool, locale) }}</div>
          </div>
          <button
            class="star-btn"
            :class="{ active: favorites.includes(tool.id) }"
            :title="favorites.includes(tool.id) ? pickText('取消收藏', 'Remove favorite') : pickText('添加收藏', 'Add favorite')"
            @click.stop="$emit('toggleFavorite', tool.id)"
          >
            <Star :size="13" :fill="favorites.includes(tool.id) ? 'currentColor' : 'none'" />
          </button>
        </div>
      </div>

      <!-- 空搜索结果 -->
      <div v-else class="empty-state">
        <HelpCircle :size="28" class="empty-icon" />
        <div class="empty-text">{{ pickText('未找到匹配的工具', 'No matching tools found') }}</div>
        <div class="empty-hint">{{ pickText('请尝试更换搜索词或重置筛选分类', 'Try another keyword or clear category filter') }}</div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  width: 280px;
  min-width: 250px;
  height: 100%;
  border-right: 1px solid var(--color-line);
  background: var(--color-sidebar, var(--color-surface));
  user-select: none;
  overflow: hidden;
}

/* 搜索框 */
.search-box {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--color-line);
}

.search-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.search-actions {
  display: flex;
  align-items: center;
  gap: 3px;
}

.search-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid var(--color-line);
  background: var(--color-surface);
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.search-action-btn:hover {
  background: var(--color-surface-2);
  color: var(--color-brand);
  border-color: var(--color-brand);
}

.search-action-btn.active {
  color: var(--color-brand);
  background: color-mix(in srgb, var(--color-brand) 12%, transparent);
  border-color: color-mix(in srgb, var(--color-brand) 30%, transparent);
}

.search-icon {
  position: absolute;
  left: 9px;
  color: var(--color-ink-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  height: 32px;
  padding: 0 28px 0 28px;
  font-size: 12px;
  border-radius: 6px;
  border: 1px solid var(--color-input);
  background: var(--color-canvas);
  color: var(--color-ink);
  outline: none;
  transition: all 0.15s ease;
  box-sizing: border-box;
}

.search-input:focus {
  border-color: var(--color-brand);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-brand) 25%, transparent);
}

.clear-btn {
  position: absolute;
  right: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
}

.clear-btn:hover {
  background: color-mix(in srgb, var(--color-ink) 10%, transparent);
  color: var(--color-ink);
}

/* 分类标签导航 */
.categories-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--color-line);
  background: color-mix(in srgb, var(--color-ink) 3%, transparent);
}

.cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  font-size: 11.5px;
  border-radius: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-ink-muted);
  cursor: pointer;
  transition: all 0.15s ease;
}

.cat-chip:hover {
  background: color-mix(in srgb, var(--color-ink) 6%, transparent);
  color: var(--color-ink);
}

.cat-chip.active {
  background: color-mix(in srgb, var(--color-brand) 15%, transparent);
  border-color: color-mix(in srgb, var(--color-brand) 30%, transparent);
  color: var(--color-brand);
  font-weight: 500;
}

.cat-chip-count {
  font-size: 10px;
  opacity: 0.8;
  background: color-mix(in srgb, var(--color-ink) 8%, transparent);
  color: var(--color-ink);
  padding: 1px 4px;
  border-radius: 10px;
}

.cat-chip.active .cat-chip-count {
  background: color-mix(in srgb, var(--color-brand) 25%, transparent);
  color: var(--color-brand);
  opacity: 1;
}

/* 工具列表 */
.tool-list-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.list-section-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 4px 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--color-ink-muted);
}

.section-star {
  color: var(--color-warn, #f59e0b);
}

.list-divider {
  height: 1px;
  margin: 8px 6px;
  background: var(--color-line);
}

.tool-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tool-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s ease;
}

.tool-item:hover {
  background: color-mix(in srgb, var(--color-ink) 5%, transparent);
}

.tool-item.active {
  background: color-mix(in srgb, var(--color-brand) 15%, transparent);
  border-color: color-mix(in srgb, var(--color-brand) 25%, transparent);
}

.tool-icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--color-ink) 6%, transparent);
  color: var(--color-ink);
  flex-shrink: 0;
  transition: all 0.15s ease;
}

.tool-item.active .tool-icon-box {
  background: var(--color-brand);
  color: var(--color-brand-ink, #ffffff);
}

.tool-info {
  flex: 1;
  min-width: 0;
}

.tool-name {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--color-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tool-item.active .tool-name {
  color: var(--color-brand);
  font-weight: 600;
}

.tool-desc {
  font-size: 11px;
  color: var(--color-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 1px;
}

.star-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: var(--color-ink-muted);
  opacity: 0;
  cursor: pointer;
  transition: all 0.15s ease;
  flex-shrink: 0;
}

.tool-item:hover .star-btn,
.star-btn.active {
  opacity: 1;
}

.star-btn.active {
  color: var(--color-warn, #f59e0b);
}

.star-btn:hover {
  background: color-mix(in srgb, var(--color-ink) 10%, transparent);
  color: var(--color-warn, #f59e0b);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 48px 16px;
  text-align: center;
}

.empty-icon {
  color: var(--color-ink-muted);
  opacity: 0.5;
  margin-bottom: 8px;
}

.empty-text {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-ink);
}

.empty-hint {
  font-size: 11.5px;
  color: var(--color-ink-muted);
  margin-top: 4px;
}
</style>
