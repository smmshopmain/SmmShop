import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales, publishedLocales } from "@/lib/i18n";
import { serverSeoSettings } from "@/lib/server-api";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const canonical = `${siteUrl}/${locale}`;
  const seo = await serverSeoSettings();
  const published = publishedLocales.includes(locale);
  const indexable = published && seo?.indexPublicPages === true;
  const title = seo?.defaultTitle || "SMM Panel | Social Growth, Simplified";
  const description = seo?.defaultDescription || "Manage social media services, orders, wallet, and support from one professional reseller workspace.";

  return {
    title: {
      default: title,
      template: "%s | SMM Panel",
    },
    description,
    alternates: {
      canonical,
      languages: indexable
        ? { en: `${siteUrl}/en`, "x-default": `${siteUrl}/en` }
        : undefined,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
    verification: seo?.googleVerification ? { google: seo.googleVerification } : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "SMM Shop",
      locale,
      type: "website",
      ...(seo?.socialImageUrl ? { images: [{ url: seo.socialImageUrl }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(seo?.socialImageUrl ? { images: [seo.socialImageUrl] } : {}),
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
            "@graph": [
              {
                "@type": "Organization",
                name: "SMM Shop",
                url: siteUrl,
              },
              {
                "@type": "WebSite",
                name: "SMM Shop",
                url: siteUrl,
                inLanguage: locale,
              },
            ],
          }),
        }}
      />
      {children}
    </>
  );
}
