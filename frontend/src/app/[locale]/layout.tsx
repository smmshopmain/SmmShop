import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LanguageSelector } from "@/components/language-selector";
import { isLocale, locales, localeNames, publishedLocales, type Locale } from "@/lib/i18n";
import { serverApiJson } from "@/lib/server-api";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};

  const canonical = `${siteUrl}/${locale}`;
  let seo: { defaultTitle?: string; defaultDescription?: string; socialImageUrl?: string; googleVerification?: string; indexPublicPages?: boolean } = {};
  try {
    seo = await serverApiJson("/api/internal/seo-settings", {
      headers: {
        "x-seo-internal-secret":
          process.env.SEO_INTERNAL_SECRET?.trim() ??
          process.env.CRON_SECRET?.trim() ??
          "",
      },
    }).catch(() => ({}));
  } catch {
    seo = {};
  }
  const published = publishedLocales.includes(locale);
  const indexable = published && seo.indexPublicPages !== false;

  return {
    title: {
      default: seo.defaultTitle || "SMM Panel | Social Growth, Simplified",
      template: "%s | SMM Panel",
    },
    description: seo.defaultDescription || "Manage social media services, orders, wallet, and support from one professional reseller workspace.",
    alternates: {
      canonical,
      languages: indexable
        ? { en: `${siteUrl}/en`, "x-default": `${siteUrl}/en` }
        : undefined,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    verification: seo.googleVerification ? { google: seo.googleVerification } : undefined,
    openGraph: {
      title: "SMM Shop",
      description: "Social growth and reseller services.",
      url: canonical,
      siteName: "SMM Shop",
      locale,
      type: "website",
      ...(seo.socialImageUrl ? { images: [{ url: seo.socialImageUrl }] } : {}),
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "SMM Shop",
            url: siteUrl,
            inLanguage: localeNames[locale as Locale],
          }),
        }}
      />
      <LanguageSelector locale={locale} />
      {children}
    </>
  );
}
