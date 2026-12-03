import React from "react";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import {
  DEFAULT_MOTION_SETTINGS,
  MotionSettingsProvider,
} from "@/components/motion-settings-provider";
import { CopyProtection } from "@/components/copy-protection";
import { LanguageProvider } from "@/components/language-provider";
import { LanguageSelector } from "@/components/language-selector";
import { SitePopup } from "@/components/site-popup";
import { defaultLocale, isLocale, localeFromAcceptLanguage } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SMM Panel | Social Growth, Simplified",
    template: "%s | SMM Panel",
  },
  description: "Manage social media services, orders, wallet, and support from one modern reseller workspace.",
  openGraph: {
    type: "website",
    siteName: "SMM Shop",
    title: "SMM Panel | Social Growth, Simplified",
    description: "Manage social media services, orders, wallet, and support from one professional reseller workspace.",
  },
  twitter: {
    card: "summary_large_image",
    title: "SMM Panel | Social Growth, Simplified",
    description: "Manage social media services, orders, wallet, and support from one professional reseller workspace.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialMotionSettings = DEFAULT_MOTION_SETTINGS;
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const cookieLocale = cookieStore.get("smm_locale")?.value;
  const automaticLocale = cookieStore.get("smm_locale_auto")?.value === "1";
  const initialLocale = !automaticLocale && cookieLocale && isLocale(cookieLocale)
    ? cookieLocale
    : localeFromAcceptLanguage(requestHeaders.get("accept-language")) ?? defaultLocale;

  return (
    <html
      lang={initialLocale}
      dir={initialLocale === "ar" ? "rtl" : "ltr"}
      className="h-full antialiased"
      data-scroll-behavior="smooth"
      data-design={initialMotionSettings.designPreset}
      data-motion={initialMotionSettings.animationsEnabled ? "on" : "off"}
      data-motion-entrance={initialMotionSettings.entranceEnabled ? "on" : "off"}
      data-motion-floating={initialMotionSettings.floatingEnabled ? "on" : "off"}
      data-motion-hover={initialMotionSettings.hoverEnabled ? "on" : "off"}
      data-loading-animations={initialMotionSettings.animationsEnabled && initialMotionSettings.loadingAnimationsEnabled ? "on" : "off"}
      style={{
        "--motion-accent": initialMotionSettings.animationColor,
        "--motion-speed": String(initialMotionSettings.animationSpeed),
      } as React.CSSProperties}
    >
      <body className="min-h-full text-neutral-950">
        <LanguageProvider initialLocale={initialLocale}>
          <MotionSettingsProvider initialSettings={initialMotionSettings}>
            <LanguageSelector />
            <CopyProtection />
            <React.Suspense fallback={null}>{children}</React.Suspense>
            <SitePopup />
          </MotionSettingsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
