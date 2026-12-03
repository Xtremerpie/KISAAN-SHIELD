import { en, type TranslationSchema } from './en';
import { hi } from './hi';
import { pa } from './pa';

export type SupportedLanguage = 'en' | 'hi' | 'pa';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  speechLocale: string;
  scriptLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    speechLocale: 'pa-IN',
    scriptLabel: 'Gurmukhi',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    speechLocale: 'hi-IN',
    scriptLabel: 'Devanagari',
  },
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    speechLocale: 'en-IN',
    scriptLabel: 'Latin',
  },
];

// Extensible registry prepared for Bengali (bn), Marathi (mr), Gujarati (gu), etc.
export const TRANSLATIONS: Record<SupportedLanguage, TranslationSchema> = {
  en,
  hi,
  pa,
};
