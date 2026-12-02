"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { apiFetch } from "@/lib/client-api";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";

type LanguageContextValue = {
  locale: Locale;
  accountLanguageLoaded: boolean;
  accountAuthenticated: boolean;
  changeLanguage: (locale: Locale) => Promise<void>;
  applyLanguagePreference: (preferred: Locale, automatic: boolean) => void;
  syncLocaleFromRoute: (locale: Locale) => void;
};

type AuthStateChangedDetail = {
  authenticated?: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function deviceLocale(): Locale {
  if (typeof navigator === "undefined") return defaultLocale;
  const languages = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : navigator.language ? [navigator.language] : [];
  for (const language of languages) {
    const locale = language.toLowerCase().split(/[-_]/)[0] ?? "";
    if (isLocale(locale)) return locale;
  }
  return defaultLocale;
}

function readCookie(name: string) {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith(`${name}=`));
  return cookie?.slice(name.length + 1) ?? "";
}

function persistLocale(locale: Locale, automatic: boolean, manual: boolean) {
  document.cookie = `smm_locale=${locale}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  document.cookie = `smm_locale_auto=${automatic ? "1" : "0"}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  document.cookie = `smm_locale_manual=${manual ? "1" : "0"}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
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
  const [accountAuthenticated, setAccountAuthenticated] = useState(false);
  const userChangedLanguage = useRef(false);
  const manualLocale = useRef(false);

  const applyLanguagePreference = useCallback((preferred: Locale, automatic: boolean) => {
    const nextLocale = automatic ? deviceLocale() : preferred;
    manualLocale.current = !automatic;
    setLocale(nextLocale);
    persistLocale(nextLocale, automatic, !automatic);
  }, []);

  const syncLocaleFromRoute = useCallback((routeLocale: Locale) => {
    const automatic = readCookie("smm_locale_auto") === "1";
    manualLocale.current = false;
    setLocale(routeLocale);
    persistLocale(routeLocale, automatic, false);
  }, []);

  const changeLanguage = useCallback(async (nextLocale: Locale) => {
    userChangedLanguage.current = true;
    if (accountLanguageLoaded) {
      const response = await apiFetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferredLanguage: nextLocale,
          automaticLanguageDetection: false,
        }),
      });
      const result = await response.json();
      if (!response.ok || result?.ok !== true) {
        if (response.status === 401 || response.status === 403 || result?.message === "Unauthorized") {
          setAccountLanguageLoaded(false);
          setAccountAuthenticated(false);
        } else {
          throw new Error(result?.message ?? "Unable to save the language preference.");
        }
      }
    }

    setLocale(nextLocale);
    manualLocale.current = true;
    persistLocale(nextLocale, false, true);
  }, [accountLanguageLoaded]);

  useEffect(() => {
    const localeMode = readCookie("smm_locale_auto");
    const hasSavedLocale = Boolean(readCookie("smm_locale"));
    manualLocale.current = readCookie("smm_locale_manual") === "1"
      || (localeMode === "" && hasSavedLocale);
    persistLocale(locale, localeMode === "1" && !manualLocale.current, manualLocale.current);
  }, [locale]);

  useEffect(() => {
    let active = true;

    async function loadAccountLanguage() {
      const response = await apiFetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) {
        if (active) {
          setAccountLanguageLoaded(false);
          setAccountAuthenticated(false);
        }
        return;
      }
      if (!response.ok) throw new Error(`Unable to load account language (HTTP ${response.status}).`);

      const result = await response.json();
      if (result?.ok !== true) throw new Error(result?.message ?? "Unable to load account language.");
      const data = result.data ?? result;
      if (active) {
        setAccountLanguageLoaded(true);
        setAccountAuthenticated(true);
      }
      if (!isLocale(data.preferredLanguage) || userChangedLanguage.current) return;

      const automatic = data.automaticLanguageDetection === true;
      const savedLocale = readCookie("smm_locale");
      const hasManualCookie = readCookie("smm_locale_manual") === "1";
      const nextLocale = automatic
        ? hasManualCookie && isLocale(savedLocale) ? savedLocale : deviceLocale()
        : data.preferredLanguage;
      manualLocale.current = !automatic || hasManualCookie;
      if (active) {
        setLocale(nextLocale);
        persistLocale(nextLocale, automatic && !hasManualCookie, manualLocale.current);
      }
    }

    const refreshAccountLanguage = (newSession = false) => {
      userChangedLanguage.current = false;
      if (newSession) {
        manualLocale.current = false;
        document.cookie = "smm_locale_manual=; Path=/; Max-Age=0; SameSite=Lax";
      }
      void loadAccountLanguage().catch((error: unknown) => {
        console.error("Unable to load the account language preference.", error);
      });
    };

    refreshAccountLanguage();
    const handleAuthStateChanged = (event: Event) => {
      const detail = (event as CustomEvent<AuthStateChangedDetail>).detail;
      if (typeof detail?.authenticated === "boolean") {
        setAccountAuthenticated(detail.authenticated);
      }
      setAccountLanguageLoaded(false);
      refreshAccountLanguage(true);
    };
    window.addEventListener("auth-state-changed", handleAuthStateChanged);

    return () => {
      active = false;
      window.removeEventListener("auth-state-changed", handleAuthStateChanged);
    };
  }, []);

  return (
    <LanguageContext.Provider value={{ locale, accountLanguageLoaded, accountAuthenticated, changeLanguage, applyLanguagePreference, syncLocaleFromRoute }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider.");
  return context;
}
