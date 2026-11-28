import ar from "./ar.json";
import en from "./en.json";

export type Locale = "ar" | "en";
export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "smmem_locale";
export const LOCALES: Locale[] = ["ar", "en"];

type Dict = Record<string, string>;
const dicts: Record<Locale, Dict> = { ar: ar as Dict, en: en as Dict };

export function isLocale(v: unknown): v is Locale {
  return v === "ar" || v === "en";
}

/** Ar -> en -> key. Vars replace `{name}` placeholders. */
export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const raw = dicts[locale][key] ?? dicts.en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
}

function readCookieLocale(): Locale {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=(\\w+)`));
    return isLocale(m?.[1]) ? m[1] : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

// Server renders the default; the browser reads the remembered choice at load.
// A switch reloads the page, so module-level strings are always current.
let activeLocale: Locale = typeof document === "undefined" ? DEFAULT_LOCALE : readCookieLocale();

export function currentLocale(): Locale {
  return activeLocale;
}

/** Translate with the active locale. Use for every user-visible string. */
export function t(key: string, vars?: Record<string, string | number>): string {
  return translate(activeLocale, key, vars);
}
