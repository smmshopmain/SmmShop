import React from "react";
import type { Metadata } from "next";
import {
  DEFAULT_MOTION_SETTINGS,
  MotionSettingsProvider,
} from "@/components/motion-settings-provider";
import { CopyProtection } from "@/components/copy-protection";
import { SitePopup } from "@/components/site-popup";
import { serverApiJson } from "@/lib/server-api";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  let seo: { defaultTitle?: string; defaultDescription?: string; socialImageUrl?: string; googleVerification?: string } = {};
  try {
    seo = await serverApiJson("/api/internal/seo-settings", {
      headers: {
        "x-seo-internal-secret":
          process.env.SEO_INTERNAL_SECRET?.trim() ??
          process.env.CRON_SECRET?.trim() ??
          "",
      },
    });
  } catch {
    seo = {};
  }
  return {
    title: {
      default: seo.defaultTitle || "SMM Panel | Social Growth, Simplified",
      template: "%s | SMM Panel",
    },
    description: seo.defaultDescription || "Manage social media services, orders, wallet, and support from one modern reseller workspace.",
    verification: seo.googleVerification ? { google: seo.googleVerification } : undefined,
    openGraph: seo.socialImageUrl ? { images: [{ url: seo.socialImageUrl }] } : undefined,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialMotionSettings = DEFAULT_MOTION_SETTINGS;

  return (
    <html
      lang="en"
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
        <MotionSettingsProvider initialSettings={initialMotionSettings}>
          <CopyProtection />
          <React.Suspense fallback={null}>{children}</React.Suspense>
          <SitePopup />
        </MotionSettingsProvider>
      </body>
    </html>
  );
}
