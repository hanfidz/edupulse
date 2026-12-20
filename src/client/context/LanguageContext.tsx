import React, { createContext, useContext, useEffect, useState } from 'react';
import { en } from '../i18n/en';
import { ms } from '../i18n/ms';
import { ar } from '../i18n/ar';

export type Lang = 'en' | 'ms' | 'ar';

const TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en,
  ms,
  ar,
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('edupulse_lang');
    return saved === 'ms' || saved === 'ar' || saved === 'en' ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('edupulse_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
