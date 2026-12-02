import type { MetadataRoute } from "next";
import { publishedLocales } from "@/lib/i18n";
import { SERVICE_PLATFORMS } from "@/lib/service-platforms";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const localePages = publishedLocales.map((locale) => ({
    url: `${siteUrl}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: locale === "en" ? 1 : 0.8,
  }));
  const servicePages = publishedLocales.flatMap((locale) =>
    SERVICE_PLATFORMS.map((platform) => ({
      url: `${siteUrl}/${locale}/services/${platform.id}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: locale === "en" ? 0.8 : 0.6,
    })),
  );
  return [...localePages, ...servicePages];
}
