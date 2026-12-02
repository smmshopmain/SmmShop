"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/components/language-provider";
import { isLocale, localeNames, locales, type Locale } from "@/lib/i18n";

export function LanguageSelector() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, accountLanguageLoaded, accountAuthenticated, changeLanguage, syncLocaleFromRoute } = useLanguage();
  const [error, setError] = useState("");
  const segments = (pathname ?? "/").split("/").filter(Boolean);
  const routeLocale = segments[0] && isLocale(segments[0]) ? segments[0] : null;
  const restPath = segments.slice(1).join("/");
  const selectedLocale = routeLocale ?? locale;
  const isAccountRoute = pathname?.startsWith("/dashboard") || pathname?.startsWith("/admin");

  useEffect(() => {
    const activeLocale = routeLocale ?? locale;
    document.documentElement.lang = activeLocale;
    document.documentElement.dir = activeLocale === "ar" ? "rtl" : "ltr";
    if (routeLocale && accountLanguageLoaded && routeLocale !== locale) {
      const suffix = `${window.location.search}${window.location.hash}`;
      router.replace(`/${locale}${restPath ? `/${restPath}` : ""}${suffix}`, { scroll: false });
    } else if (routeLocale && !accountLanguageLoaded && routeLocale !== locale) {
      syncLocaleFromRoute(routeLocale);
    }
  }, [accountLanguageLoaded, locale, pathname, restPath, routeLocale, router, syncLocaleFromRoute]);

  async function handleLocaleChange(nextLocale: Locale) {
    setError("");
    try {
      await changeLanguage(nextLocale);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save the language preference.");
      return;
    }

    if (routeLocale && !accountLanguageLoaded) {
      const rest = segments.slice(1);
      router.push(`/${nextLocale}${rest.length ? `/${rest.join("/")}` : ""}`);
    }
  }

  if (accountAuthenticated || accountLanguageLoaded || isAccountRoute) return null;

  return (
    <>
      <label className="fixed right-4 top-4 z-50 flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-bold text-slate-700 shadow-lg backdrop-blur">
        <span className="sr-only">Language</span>
        <select
          aria-label="Language"
          value={selectedLocale}
          onChange={(event) => void handleLocaleChange(event.target.value as Locale)}
          className="bg-transparent outline-none"
        >
          {locales.map((item) => (
            <option key={item} value={item}>
              {localeNames[item]}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="fixed right-4 top-14 z-50 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white" role="alert">{error}</p>}
    </>
  );
}
