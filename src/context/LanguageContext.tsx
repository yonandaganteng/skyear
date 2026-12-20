import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Lang } from '../types';
import {
  TRANSLATIONS,
  readStoredLang,
  writeStoredLang,
  type Dictionary,
} from '../lib/i18n';

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(readStoredLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeStoredLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === 'id' ? 'en' : 'id';
      writeStoredLang(next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TRANSLATIONS[lang].meta.pageTitle;
  }, [lang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: TRANSLATIONS[lang],
    }),
    [lang, setLang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}

/**
 * Segmented glassmorphism toggle pill: `ID | EN`
 */
export const LanguageToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.nav.langToggleAria}
      className={`pointer-events-auto inline-flex h-10 shrink-0 items-center rounded-full border border-white/15 bg-white/[0.05] p-0.5 backdrop-blur-md ${className}`}
    >
      {(['id', 'en'] as const).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            className={`inline-flex h-full min-w-[36px] items-center justify-center rounded-full px-2.5 text-[11px] font-semibold tracking-wide transition ${
              active
                ? 'bg-[#F5B700]/22 text-[#FEF08A] shadow-[inset_0_0_0_1px_rgba(245,183,0,0.45)]'
                : 'text-slate-400 hover:text-[#F8FAFC]'
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
};
