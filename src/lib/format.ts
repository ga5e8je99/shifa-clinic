import type { Locale } from "@/lib/locale";

export const CURRENCY = "SAR";
const AR_LOCALE = "ar-SA-u-nu-latn";
const EN_LOCALE = "en-US";

export function money(value: number | string | { toString(): string } | null | undefined, locale: Locale = "ar"): string {
  const n = value === null || value === undefined ? 0 : Number(value.toString());
  return new Intl.NumberFormat(locale === "ar" ? AR_LOCALE : EN_LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: Number(value?.toString() ?? 0) % 1 === 0 ? 0 : 2,
  }).format(Number.isFinite(n) ? n : 0);
}

export function num(value: number | string | null | undefined, locale: Locale = "ar"): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat(locale === "ar" ? AR_LOCALE : EN_LOCALE).format(Number.isFinite(n) ? n : 0);
}

export function date(value: Date | string | null | undefined, locale: Locale = "ar"): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale === "ar" ? AR_LOCALE : EN_LOCALE, {
    year: "numeric", month: "short", day: "2-digit",
  }).format(d);
}

export function dateTime(value: Date | string | null | undefined, locale: Locale = "ar"): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale === "ar" ? AR_LOCALE : EN_LOCALE, {
    year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(d);
}

export function time(value: Date | string | null | undefined, locale: Locale = "ar"): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale === "ar" ? AR_LOCALE : EN_LOCALE, {
    hour: "2-digit", minute: "2-digit",
  }).format(d);
}

export function age(dateOfBirth: Date | string): number {
  const dob = typeof dateOfBirth === "string" ? new Date(dateOfBirth) : dateOfBirth;
  const diff = Date.now() - dob.getTime();
  return Math.floor(diff / (365.25 * 24 * 3600 * 1000));
}

export function toDateInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toDateTimeInput(value: Date | string | null | undefined): string {
  if (!value) return "";
  const d = typeof value === "string" ? new Date(value) : value;
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
