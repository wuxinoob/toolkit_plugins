import { ref, computed } from 'vue';

export type LocaleTag = 'zh-CN' | 'en-US';

const currentLocale = ref<LocaleTag>('zh-CN');
let unsubI18n: (() => void) | null = null;

function resolveLocaleTag(snapshot: any): LocaleTag {
  const raw = String(snapshot?.resolvedLocale || snapshot?.locale || 'zh-CN').toLowerCase();
  return raw.startsWith('en') ? 'en-US' : 'zh-CN';
}

export async function initI18n(ctx: any) {
  disposeI18n();
  if (ctx?.i18n?.onChange) {
    unsubI18n = ctx.i18n.onChange((snapshot: any) => {
      const next = resolveLocaleTag(snapshot);
      if (next !== currentLocale.value) {
        currentLocale.value = next;
      }
    });
  }
  if (ctx?.i18n?.get) {
    try {
      const snap = await ctx.i18n.get();
      currentLocale.value = resolveLocaleTag(snap);
    } catch (_) {}
  }
}

export function disposeI18n() {
  try {
    unsubI18n?.();
  } catch (_) {}
  unsubI18n = null;
}

export const isEn = computed(() => currentLocale.value === 'en-US');

export function pickText(zh: string, en: string): string {
  return currentLocale.value === 'en-US' ? en : zh;
}

export const i18nService = {
  locale: currentLocale,
  isEn,
  t: pickText,
  init: initI18n,
  dispose: disposeI18n,
};
