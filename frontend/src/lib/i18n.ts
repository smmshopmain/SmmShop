export const locales = ["en", "hi", "es", "fr", "de", "ar", "pt", "ru", "zh", "ja", "id", "tr"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const publishedLocales: readonly Locale[] = ["en"];

export const localeNames: Record<Locale, string> = {
  en: "English",
  hi: "हिन्दी",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  ar: "العربية",
  pt: "Português",
  ru: "Русский",
  zh: "中文",
  ja: "日本語",
  id: "Bahasa Indonesia",
  tr: "Türkçe",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getLocale(value: string | null | undefined): Locale {
  if (!value) return defaultLocale;
  const normalized = value.toLowerCase().split(/[-_]/)[0];
  return isLocale(normalized) ? normalized : defaultLocale;
}

export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return defaultLocale;
  const candidates = header
    .split(",")
    .map((entry) => {
      const [tag, ...parameters] = entry.trim().split(";");
      const quality = parameters.find((item) => item.trim().startsWith("q="));
      const q = quality ? Number(quality.trim().slice(2)) : 1;
      return { tag: tag?.trim() ?? "", q: Number.isFinite(q) ? q : 0 };
    })
    .sort((a, b) => b.q - a.q);

  for (const candidate of candidates) {
    const locale = getLocale(candidate.tag);
    if (locale !== defaultLocale || candidate.tag.toLowerCase().startsWith("en")) return locale;
  }
  return defaultLocale;
}
