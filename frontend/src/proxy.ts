import { NextRequest, NextResponse } from "next/server";
import { defaultLocale, isLocale, localeFromAcceptLanguage } from "@/lib/i18n";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname !== "/" || request.headers.get("next-router-prefetch")) {
    return NextResponse.next();
  }

  const cookieLocale = request.cookies.get("smm_locale")?.value;
  const automaticLocale = request.cookies.get("smm_locale_auto")?.value === "1";
  if (!automaticLocale && cookieLocale && isLocale(cookieLocale)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${cookieLocale}`;
    return NextResponse.redirect(url);
  }

  const locale = localeFromAcceptLanguage(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale === defaultLocale ? defaultLocale : locale}`;
  const response = NextResponse.redirect(url);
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
