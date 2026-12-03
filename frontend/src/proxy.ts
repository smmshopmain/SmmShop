import { NextRequest, NextResponse } from "next/server";
import { defaultLocale, isLocale, localeFromAcceptLanguage } from "@/lib/i18n";

function isSearchCrawler(userAgent: string) {
  return /googlebot|bingbot|duckduckbot|baiduspider|yandex|slurp/i.test(userAgent);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname !== "/" || request.headers.get("next-router-prefetch")) {
    return NextResponse.next();
  }

  const searchCrawler = isSearchCrawler(request.headers.get("user-agent") ?? "");
  const cookieLocale = request.cookies.get("smm_locale")?.value;
  const automaticLocale = request.cookies.get("smm_locale_auto")?.value === "1";
  if (!searchCrawler && !automaticLocale && cookieLocale && isLocale(cookieLocale)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${cookieLocale}`;
    const response = NextResponse.redirect(url);
    response.headers.set("Vary", "Accept-Language, Cookie, User-Agent");
    return response;
  }

  const locale = searchCrawler
    ? defaultLocale
    : localeFromAcceptLanguage(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}`;
  const response = NextResponse.redirect(url);
  response.headers.set("Vary", "Accept-Language, Cookie, User-Agent");
  response.cookies.set("smm_locale", locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  response.cookies.set("smm_locale_auto", "1", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: ["/"],
};
