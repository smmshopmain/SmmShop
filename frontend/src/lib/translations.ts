import { defaultLocale, isLocale, locales, type Locale } from "@/lib/i18n";

export type PublicMessageKey =
  | "brandTagline"
  | "eyebrow"
  | "titlePrimary"
  | "titleAccent"
  | "description"
  | "getStarted"
  | "signIn";

export type TranslationStatus = "reviewed" | "fallback";

export const englishMessages: Record<PublicMessageKey, string> = {
  brandTagline: "Social growth services",
  eyebrow: "Built for resellers",
  titlePrimary: "Social growth",
  titleAccent: "made simpler.",
  description: "Run your services, orders, wallet, and customer support from one clear, professional workspace.",
  getStarted: "Get started",
  signIn: "Sign in",
};

export const translationStatus: Record<Locale, TranslationStatus> = {
  en: "reviewed",
  hi: "fallback",
  es: "fallback",
  fr: "fallback",
  de: "fallback",
  ar: "fallback",
  pt: "fallback",
  ru: "fallback",
  zh: "fallback",
  ja: "fallback",
  id: "fallback",
  tr: "fallback",
};

export function getPublicMessage(locale: string, key: PublicMessageKey): string {
  if (!isLocale(locale) || locale === defaultLocale) return englishMessages[key];
  if (translationStatus[locale] !== "reviewed") return englishMessages[key];
  return englishMessages[key];
}

export function isReviewedLocale(locale: string): locale is Locale {
  return isLocale(locale) && translationStatus[locale] === "reviewed";
}

export function incompleteLocales() {
  return locales.filter((locale) => translationStatus[locale] !== "reviewed");
}
