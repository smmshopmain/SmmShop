import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, publishedLocales } from "@/lib/i18n";
import { getServicePlatform, SERVICE_PLATFORMS } from "@/lib/service-platforms";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    SERVICE_PLATFORMS.map((platform) => ({ locale, slug: platform.id })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const platform = getServicePlatform(slug);
  if (!platform) return {};
  const canonical = `${siteUrl}/${locale}/services/${slug}`;
  const title = `${platform.label} Services`;
  const indexable = publishedLocales.includes(locale);

  return {
    title,
    description: `Explore available ${platform.label} social media services and place orders through SMM Shop.`,
    alternates: {
      canonical,
      languages: indexable
        ? { en: `${siteUrl}/en/services/${slug}`, "x-default": `${siteUrl}/en/services/${slug}` }
        : undefined,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function LocalizedServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const platform = getServicePlatform(slug);
  if (!platform) notFound();

  const pageUrl = `${siteUrl}/${locale}/services/${slug}`;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/${locale}` },
      { "@type": "ListItem", position: 2, name: `${platform.label} Services`, item: pageUrl },
    ],
  };

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-24 sm:px-8" lang={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-slate-600">
        <Link href={`/${locale}` as never}>Home</Link>
        <span aria-hidden="true"> / </span>
        <span>{platform.label} Services</span>
      </nav>
      <article className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-800">Service catalog</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">{platform.label} Services</h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
          Browse available {platform.label} services, compare catalog pricing, and manage orders from your SMM Shop workspace.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link
            href={`/${locale}/dashboard/services` as never}
            className="rounded-xl bg-teal-700 px-5 py-3 text-center text-sm font-bold text-white"
          >
            Explore services
          </Link>
          <Link
            href="/register"
            className="rounded-xl border border-slate-300 px-5 py-3 text-center text-sm font-bold text-slate-800"
          >
            Create account
          </Link>
        </div>
        <section className="mt-10 border-t border-slate-200 pt-8">
          <h2 className="text-2xl font-bold text-slate-950">Frequently asked questions</h2>
          <div className="mt-5 space-y-5">
            <section>
              <h3 className="font-bold text-slate-900">Which {platform.label} services are available?</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                The active catalog is determined by current synchronized providers and can change over time. Review the live catalog before placing an order.
              </p>
            </section>
            <section>
              <h3 className="font-bold text-slate-900">Are delivery outcomes guaranteed?</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                No specific rankings or engagement outcomes are guaranteed. Refer to the service description and provider terms before purchase.
              </p>
            </section>
          </div>
        </section>
      </article>
    </main>
  );
}
