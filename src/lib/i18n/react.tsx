"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, currentLocale, type Locale } from "./index";

type Ctx = { locale: Locale; setLocale: (l: Locale) => void };

const I18nContext = createContext<Ctx>({ locale: DEFAULT_LOCALE, setLocale: () => {} });

/** Keeps <html lang/dir> in step with the active locale and exposes a switch. */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  // currentLocale() is the cookie choice in the browser, the default on the server.
  const [locale] = useState<Locale>(currentLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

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
