"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { apiFetch } from "@/lib/client-api";
import { defaultLocale, getLocale, isLocale, type Locale } from "@/lib/i18n";

type LanguageContextValue = {
  locale: Locale;
  accountLanguageLoaded: boolean;
  changeLanguage: (locale: Locale) => Promise<void>;
  applyLanguagePreference: (preferred: Locale, automatic: boolean) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function deviceLocale(): Locale {
  if (typeof navigator === "undefined") return defaultLocale;
  for (const language of navigator.languages) {
    const locale = language.toLowerCase().split(/[-_]/)[0] ?? "";
    if (isLocale(locale)) return locale;
  }
  return getLocale(navigator.language);
}

function persistLocale(locale: Locale) {
  document.cookie = `smm_locale=${locale}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initialLocale);
  const [accountLanguageLoaded, setAccountLanguageLoaded] = useState(false);
  const userChangedLanguage = useRef(false);

  const applyLanguagePreference = useCallback((preferred: Locale, automatic: boolean) => {
    const nextLocale = automatic ? deviceLocale() : preferred;
    setLocale(nextLocale);
    persistLocale(nextLocale);
  }, []);

  const changeLanguage = useCallback(async (nextLocale: Locale) => {
    userChangedLanguage.current = true;
    const response = await apiFetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        preferredLanguage: nextLocale,
        automaticLanguageDetection: false,
      }),
    });

    if (response.status !== 401 && response.status !== 403) {
      const result = await response.json();
      if (!response.ok || result?.ok !== true) {
        throw new Error(result?.message ?? "Unable to save the language preference.");
      }
    }

    setLocale(nextLocale);
    persistLocale(nextLocale);
  }, []);

  useEffect(() => {
    persistLocale(locale);
  }, [locale]);

  useEffect(() => {
    let active = true;

    async function loadAccountLanguage() {
      const response = await apiFetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) {
        if (active) setAccountLanguageLoaded(false);
        return;
      }
      if (!response.ok) throw new Error(`Unable to load account language (HTTP ${response.status}).`);

      const result = await response.json();
      if (result?.ok !== true) throw new Error(result?.message ?? "Unable to load account language.");
      const data = result.data ?? result;
      if (active) setAccountLanguageLoaded(true);
      if (!isLocale(data.preferredLanguage) || userChangedLanguage.current) return;

      const nextLocale = data.automaticLanguageDetection
        ? deviceLocale()
        : data.preferredLanguage;
      if (active) setLocale(nextLocale);
    }

    const refreshAccountLanguage = () => {
      userChangedLanguage.current = false;
      void loadAccountLanguage().catch((error: unknown) => {
        console.error("Unable to load the account language preference.", error);
      });
    };

    refreshAccountLanguage();
    window.addEventListener("auth-state-changed", refreshAccountLanguage);

    return () => {
      active = false;
      window.removeEventListener("auth-state-changed", refreshAccountLanguage);
    };
  }, []);

  return (
    <LanguageContext.Provider value={{ locale, accountLanguageLoaded, changeLanguage, applyLanguagePreference }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider.");
  return context;
}
