import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyParams,
  BOOTSTRAP_TRANSLATIONS,
  THAI_BOOTSTRAP_TRANSLATIONS,
  detectLanguage,
  ensureTranslations,
  fullEnglishLoaded,
  getTranslations,
  loadedTranslations,
  scheduleTranslationCatalogLoad,
  shouldEagerlyLoadEnglish,
  type Language,
} from './i18nRuntime';

export type { Language } from './i18nRuntime';

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslateFn;
  catalogVersion: number;
  ensureCatalog: () => void;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children, initialLang }: { children: ReactNode; initialLang?: Language }) {
  const [lang, setLangState] = useState<Language>(() => initialLang ?? detectLanguage());
  const [catalogVersion, setCatalogVersion] = useState(0);

  const setLang = useCallback((newLang: Language) => {
    const applyLanguage = () => {
      setLangState(newLang);
      try {
        localStorage.setItem('thaichess-lang', newLang);
      } catch {
        // Storage may be unavailable; language still applies for this session.
      }
      document.documentElement.lang = newLang;
    };

    if (newLang === 'th' && !loadedTranslations.th) {
      void ensureTranslations(newLang)
        .then(() => {
          applyLanguage();
          setCatalogVersion((version) => version + 1);
        })
        .catch(() => {
          applyLanguage();
        });
      return;
    }

    if (newLang === 'en') {
      void ensureTranslations(newLang)
        .then(() => {
          setCatalogVersion((version) => version + 1);
        })
        .catch(() => {
          // Keep bootstrap translations active even if the full catalog fails to load.
        });
    }

    applyLanguage();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (lang !== 'th' || loadedTranslations.th) {
      return;
    }

    return scheduleTranslationCatalogLoad(lang, () => {
      setCatalogVersion((version) => version + 1);
    });
  }, [lang]);

  useEffect(() => {
    if (lang !== 'en' || fullEnglishLoaded || !shouldEagerlyLoadEnglish) {
      return;
    }

    return scheduleTranslationCatalogLoad('en', () => {
      setCatalogVersion((version) => version + 1);
    });
  }, [lang]);

  const ensureCatalog = useCallback(() => {
    if (lang === 'th' && loadedTranslations.th) return;
    if (lang === 'en' && fullEnglishLoaded && loadedTranslations.en) return;
    void ensureTranslations(lang)
      .then(() => {
        setCatalogVersion((version) => version + 1);
      })
      .catch(() => {
        // Keep bootstrap translations when the catalog chunk fails to load.
      });
  }, [lang]);

  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    // Read catalogVersion so `t` refreshes after async translation catalogs load
    // (getTranslations() itself reads a mutable module-level cache).
    const translations = catalogVersion >= 0 ? getTranslations(lang) : (lang === 'th' ? THAI_BOOTSTRAP_TRANSLATIONS : BOOTSTRAP_TRANSLATIONS);
    const bootstrap = lang === 'th' ? THAI_BOOTSTRAP_TRANSLATIONS : BOOTSTRAP_TRANSLATIONS;
    return applyParams(translations[key] || bootstrap[key] || BOOTSTRAP_TRANSLATIONS[key] || key, params);
  }, [lang, catalogVersion]);

  const value = useMemo<I18nContextType>(() => ({
    lang,
    setLang,
    t,
    catalogVersion,
    ensureCatalog,
  }), [lang, setLang, t, catalogVersion, ensureCatalog]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useTranslation must be used within I18nProvider');
  return ctx;
}

export function useCurrentLanguage(): Language {
  return useContext(I18nContext)?.lang ?? detectLanguage();
}

export function useCatalogVersion(): number {
  return useContext(I18nContext)?.catalogVersion ?? 0;
}
