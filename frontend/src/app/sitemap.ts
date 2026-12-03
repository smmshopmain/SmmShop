import type { MetadataRoute } from "next";
import { publishedLocales } from "@/lib/i18n";
import { SERVICE_PLATFORMS } from "@/lib/service-platforms";
import { getActiveServicePlatformIds } from "@/lib/public-service-catalog";
import { serverSeoSettings } from "@/lib/server-api";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = await serverSeoSettings();
  if (seo?.indexPublicPages !== true) return [];

  const localePages = publishedLocales.map((locale) => ({
    url: `${siteUrl}/${locale}`,
    changeFrequency: "weekly" as const,
    priority: locale === "en" ? 1 : 0.8,
    alternates: {
      languages: {
        en: `${siteUrl}/en`,
        "x-default": `${siteUrl}/en`,
      },
    },
  }));
  const activePlatformIds = await getActiveServicePlatformIds();
  const activePlatformSet = new Set(activePlatformIds ?? []);
  const servicePages = publishedLocales.flatMap((locale) =>
    SERVICE_PLATFORMS
      .filter((platform) => activePlatformSet.has(platform.id))
      .map((platform) => ({
        url: `${siteUrl}/${locale}/services/${platform.id}`,
        changeFrequency: "weekly" as const,
        priority: locale === "en" ? 0.8 : 0.6,
        alternates: {
          languages: {
            en: `${siteUrl}/en/services/${platform.id}`,
            "x-default": `${siteUrl}/en/services/${platform.id}`,
          },
        },
      })),
  );
  return [...localePages, ...servicePages];
}
