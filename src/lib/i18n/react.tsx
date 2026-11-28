"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, currentLocale, type Locale } from "./index";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void };

const I18nContext = createContext<Ctx>({ locale: DEFAULT_LOCALE, setLocale: () => {} });

/** Keeps <html lang/dir> in step with the active locale and exposes a switch. */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const active = currentLocale();
    setLocaleState(active);
    document.documentElement.lang = active;
    document.documentElement.dir = active === "ar" ? "rtl" : "ltr";
  }, []);

  // Switching reloads so every module-level string is re-read in the new locale.
  const setLocale = useCallback((l: Locale) => {
    try {
      document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      /* cookies blocked: the choice lasts for this page only */
    }
    window.location.reload();
  }, []);

  const value = useMemo<Ctx>(() => ({ locale, setLocale }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  return useContext(I18nContext);
}
