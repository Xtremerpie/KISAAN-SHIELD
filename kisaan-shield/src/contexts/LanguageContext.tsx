import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  type LanguageOption,
  type SupportedLanguage,
} from '../locales';
import type { TranslationSchema } from '../locales/en';

interface LanguageContextValue {
  language: SupportedLanguage;
  languageMeta: LanguageOption;
  t: TranslationSchema;
  setLanguage: (lang: SupportedLanguage) => void;
  showOnboarding: boolean;
  dismissOnboarding: () => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);
const LANG_KEY = 'ks_language';
const ONBOARDED_KEY = 'ks_language_onboarded';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem(LANG_KEY) as SupportedLanguage | null;
    if (saved === 'en' || saved === 'hi' || saved === 'pa') return saved;
    return 'en';
  });

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    return localStorage.getItem(ONBOARDED_KEY) !== 'true';
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    localStorage.setItem(LANG_KEY, lang);
  };

  const dismissOnboarding = () => {
    setShowOnboarding(false);
    localStorage.setItem(ONBOARDED_KEY, 'true');
  };

  const languageMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) ?? SUPPORTED_LANGUAGES[2];

  return (
    <LanguageContext.Provider
      value={{
        language,
        languageMeta,
        t: TRANSLATIONS[language],
        setLanguage,
        showOnboarding,
        dismissOnboarding,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
