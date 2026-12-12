export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: string | undefined): value is Locale {
  return value === "ar" || value === "en";
}

export function dirFor(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

export function pick(locale: Locale, ar: string | null | undefined, en: string | null | undefined): string {
  const value = locale === "ar" ? ar : en;
  return (value && value.trim().length > 0 ? value : ar ?? en ?? "") as string;
}
