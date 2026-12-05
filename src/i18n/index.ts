import { ar } from './locales/ar';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { hi } from './locales/hi';
import { ru } from './locales/ru';
import { tr } from './locales/tr';
import { zh } from './locales/zh';
import type { VaultixTranslations } from './types';
import type { SupportedLanguage } from '../types/vaultix';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  dir: 'rtl' | 'ltr';
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'zh', nativeName: '简体中文', englishName: 'Chinese (Simplified)', dir: 'ltr' },
];

export const TRANSLATIONS: Record<SupportedLanguage, VaultixTranslations> = {
  en,
  ar,
  fr,
  es,
  tr,
  de,
  ru,
  hi,
  zh,
};

export function getLanguageMeta(code: SupportedLanguage): LanguageOption {
  return LANGUAGE_OPTIONS.find((opt) => opt.code === code) || LANGUAGE_OPTIONS[0];
}

export function interpolate(
  template: string,
  params: Record<string, string | number | boolean | null | undefined>
): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const val = params[key];
    return val === null || val === undefined ? '—' : String(val);
  });
}

export type { VaultixTranslations };
