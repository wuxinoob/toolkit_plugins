import type { Component } from 'vue';

export type ToolCategory =
  | 'all'
  | 'converters'
  | 'encoders'
  | 'formatters'
  | 'generators'
  | 'text';

export interface CategoryInfo {
  id: ToolCategory;
  name: string;
  nameEn?: string;
  icon: string;
}

export interface ToolMeta {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  category: ToolCategory;
  icon: string;
  keywords: string[];
  loader: () => Promise<{ default: Component }>;
}

export interface DevtoysState {
  activeToolId: string;
  favorites: string[];
  recents: string[];
  selectedCategory: ToolCategory;
}
