"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { localeNames, locales, type Locale } from "@/lib/i18n";

export function LanguageSelector({ locale }: { locale: Locale }) {
  const router = useRouter();

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  function changeLocale(nextLocale: Locale) {
    document.cookie = `smm_locale=${nextLocale}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    const segments = window.location.pathname.split("/").filter(Boolean);
    if (segments.length > 0 && locales.includes(segments[0] as Locale)) segments.shift();
    router.push(`/${nextLocale}${segments.length ? `/${segments.join("/")}` : ""}`);
  }

  return (
    <label className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-bold text-slate-700 shadow-lg backdrop-blur">
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        value={locale}
        onChange={(event) => changeLocale(event.target.value as Locale)}
        className="bg-transparent outline-none"
      >
        {locales.map((item) => (
          <option key={item} value={item}>
            {localeNames[item]}
          </option>
        ))}
      </select>
    </label>
  );
}
