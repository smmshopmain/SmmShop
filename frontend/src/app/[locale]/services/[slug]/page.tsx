import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  CircleHelp,
  Layers3,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { isLocale, locales, publishedLocales } from "@/lib/i18n";
import { getServicePlatform, SERVICE_PLATFORMS } from "@/lib/service-platforms";
import { getPublicPlatformServices } from "@/lib/public-service-catalog";
import { serverSeoSettings } from "@/lib/server-api";
import { getServicePageMessage } from "@/lib/translations";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export const dynamicParams = false;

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
  if (!isLocale(locale)) notFound();
  const platform = getServicePlatform(slug);
  if (!platform) notFound();
  const [seo, services] = await Promise.all([
    serverSeoSettings(),
    getPublicPlatformServices(platform.id),
  ]);
  const canonical = `${siteUrl}/${locale}/services/${slug}`;
  const title = getServicePageMessage(locale, "platformServices", platform.label);
  const description = getServicePageMessage(locale, "metadataDescription", platform.label);
  const indexable = publishedLocales.includes(locale)
    && seo?.indexPublicPages === true
    && services !== null
    && services.length > 0;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: indexable
        ? { en: `${siteUrl}/en/services/${slug}`, "x-default": `${siteUrl}/en/services/${slug}` }
        : undefined,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: false },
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

export default async function LocalizedServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const platform = getServicePlatform(slug);
  if (!platform) notFound();
  const services = await getPublicPlatformServices(platform.id);
  if (services?.length === 0) notFound();

  const pageUrl = `${siteUrl}/${locale}/services/${slug}`;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: getServicePageMessage(locale, "home"), item: `${siteUrl}/${locale}` },
      { "@type": "ListItem", position: 2, name: getServicePageMessage(locale, "platformServices", platform.label), item: pageUrl },
    ],
  };
  const benefits = [
    getServicePageMessage(locale, "benefitCatalog"),
    getServicePageMessage(locale, "benefitDetails"),
    getServicePageMessage(locale, "benefitOrders"),
  ];
  const steps = [
    { number: "01", title: getServicePageMessage(locale, "explore"), text: getServicePageMessage(locale, "stepExplore") },
    { number: "02", title: getServicePageMessage(locale, "review"), text: getServicePageMessage(locale, "stepReview") },
    { number: "03", title: getServicePageMessage(locale, "manage"), text: getServicePageMessage(locale, "stepManage") },
  ];

  return (
    <main className="public-service-page relative min-h-screen overflow-hidden px-4 pb-16 pt-20 sm:px-6 sm:pt-24 lg:px-8" lang={locale}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <div className="service-page-orb service-page-orb-left pointer-events-none absolute -left-32 top-28 size-80 rounded-full blur-3xl" aria-hidden="true" />
      <div className="service-page-orb service-page-orb-right pointer-events-none absolute -right-36 top-72 size-96 rounded-full blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-6xl">
        <nav aria-label={getServicePageMessage(locale, "breadcrumbLabel")} className="service-page-muted mb-6 flex items-center gap-2 text-sm font-medium">
          <Link href={`/${locale}` as never} className="service-page-link rounded-full px-2 py-1 transition">
            {getServicePageMessage(locale, "home")}
          </Link>
          <ChevronRight className="service-page-muted size-4" aria-hidden="true" />
          <span className="service-page-breadcrumb rounded-full px-3 py-1 shadow-sm ring-1">
            {getServicePageMessage(locale, "platformServices", platform.label)}
          </span>
        </nav>

        <section aria-labelledby="service-title" className="service-page-hero relative isolate overflow-hidden rounded-[2rem] px-6 py-10 text-white shadow-[0_30px_90px_-40px_rgba(15,23,42,0.65)] sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-30" aria-hidden="true">
            <div className="absolute -right-10 -top-32 size-96 rounded-full border border-white/20" />
            <div className="absolute -right-2 -top-24 size-80 rounded-full border border-white/15" />
            <div className="service-page-hero-glow absolute -bottom-48 right-1/4 size-96 rounded-full blur-3xl" />
          </div>

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-14">
            <div className="max-w-3xl">
              <p className="service-page-eyebrow inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.18em] backdrop-blur">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {getServicePageMessage(locale, "catalogLabel")}
              </p>
              <h1 id="service-title" className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                {getServicePageMessage(locale, "platformServices", platform.label)}
                <span className="service-page-heading-accent mt-1 block">
                  {getServicePageMessage(locale, "madeSimple")}
                </span>
              </h1>
              <p className="service-page-hero-copy mt-5 max-w-2xl text-base leading-7 sm:text-lg sm:leading-8">
                {getServicePageMessage(locale, "description", platform.label)}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard/services"
                  className="service-page-primary-button group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:shadow-xl"
                >
                  {getServicePageMessage(locale, "exploreServices")}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-white/50 hover:bg-white/10"
                >
                  <BadgeCheck className="service-page-highlight size-4" aria-hidden="true" />
                  {getServicePageMessage(locale, "createAccount")}
                </Link>
              </div>

              <div className="service-page-hero-copy mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs font-medium sm:text-sm">
                {benefits.map((item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <Check className="service-page-highlight size-4" aria-hidden="true" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <aside className="service-page-hero-card relative mx-auto w-full max-w-xs rounded-3xl border p-5 shadow-2xl shadow-slate-950/20 backdrop-blur-xl sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="service-page-highlight text-xs font-semibold uppercase tracking-[0.15em]">{getServicePageMessage(locale, "platform")}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-white">{platform.label}</p>
                </div>
                <span className="service-page-icon-tile grid size-12 shrink-0 place-items-center rounded-2xl ring-1 ring-white/10">
                  <Layers3 className="size-6" aria-hidden="true" />
                </span>
              </div>
              <div className="service-page-hero-divider my-6 h-px" />
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="service-page-icon-tile grid size-9 place-items-center rounded-xl">
                    <Zap className="size-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{getServicePageMessage(locale, "currentCatalog")}</span>
                    <span className="service-page-hero-muted mt-0.5 block text-xs">{getServicePageMessage(locale, "availability")}</span>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="service-page-icon-tile grid size-9 place-items-center rounded-xl">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{getServicePageMessage(locale, "clearDetails")}</span>
                    <span className="service-page-hero-muted mt-0.5 block text-xs">{getServicePageMessage(locale, "reviewBeforeOrder")}</span>
                  </span>
                </div>
              </div>
              <div className="service-page-hero-callout mt-6 rounded-2xl border px-4 py-3">
                <p className="service-page-hero-muted text-xs leading-5">
                  {getServicePageMessage(locale, "termsNotice")}
                </p>
              </div>
            </aside>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3" aria-label={getServicePageMessage(locale, "howCatalogWorks")}>
          {steps.map((step) => (
            <article key={step.number} className="service-page-surface rounded-2xl border p-5 shadow-sm shadow-slate-900/5 backdrop-blur sm:p-6">
              <span className="service-page-accent-text text-xs font-extrabold tracking-[0.16em]">{step.number}</span>
              <h2 className="service-page-heading mt-3 text-lg font-bold tracking-tight">{step.title}</h2>
              <p className="service-page-muted mt-2 text-sm leading-6">{step.text}</p>
            </article>
          ))}
        </section>

        {services && (
          <section aria-labelledby="live-catalog-title" className="service-page-surface mt-10 rounded-[1.75rem] border p-6 shadow-sm sm:p-8">
            <div className="mb-5">
              <h2 id="live-catalog-title" className="service-page-heading text-2xl font-extrabold tracking-tight">
                {getServicePageMessage(locale, "currentCatalog")}
              </h2>
              <p className="service-page-muted mt-2 text-sm leading-6">
                {getServicePageMessage(locale, "availability")}
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {services.slice(0, 8).map((service, index) => (
                <li key={`${service.providerServiceId}-${index}`} className="service-page-faq-list min-w-0 rounded-2xl border p-4">
                  <h3 className="service-page-heading break-words text-sm font-bold">{service.name}</h3>
                  <p className="service-page-muted mt-1 break-words text-xs">{service.category}</p>
                  <p className="service-page-accent-text mt-3 text-sm font-bold">
                    Rs.{service.sellingRate.toFixed(2)} / 1,000
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {services === null && (
          <p role="status" className="service-page-surface mt-10 rounded-2xl border p-5 text-sm">
            {getServicePageMessage(locale, "catalogUnavailable")}
          </p>
        )}

        <section aria-labelledby="faq-title" className="service-page-surface mt-10 overflow-hidden rounded-[1.75rem] border shadow-sm sm:mt-12">
          <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:p-10">
            <div>
              <p className="service-page-accent-text inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]">
                <CircleHelp className="size-4" aria-hidden="true" />
                {getServicePageMessage(locale, "needToKnow")}
              </p>
              <h2 id="faq-title" className="service-page-heading mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {getServicePageMessage(locale, "faqTitle")}
              </h2>
              <p className="service-page-muted mt-3 text-sm leading-6">
                {getServicePageMessage(locale, "faqIntro")}
              </p>
            </div>

            <div className="service-page-faq-list divide-y">
              <section className="py-5 first:pt-0 last:pb-0">
                <h3 className="service-page-heading text-base font-bold">{getServicePageMessage(locale, "availableQuestion", platform.label)}</h3>
                <p className="service-page-muted mt-2 text-sm leading-6">
                  {getServicePageMessage(locale, "availabilityAnswer")}
                </p>
              </section>
              <section className="py-5 last:pb-0">
                <h3 className="service-page-heading text-base font-bold">{getServicePageMessage(locale, "outcomesQuestion")}</h3>
                <p className="service-page-muted mt-2 text-sm leading-6">
                  {getServicePageMessage(locale, "outcomesAnswer")}
                </p>
              </section>
              <section className="py-5 last:pb-0">
                <h3 className="service-page-heading text-base font-bold">{getServicePageMessage(locale, "refundQuestion")}</h3>
                <p className="service-page-muted mt-2 text-sm leading-6">
                  {getServicePageMessage(locale, "refundAnswer")}
                </p>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
