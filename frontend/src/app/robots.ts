import type { MetadataRoute } from "next";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://smmshop.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/en/", "/en/services/"],
        disallow: [
          "/admin/",
          "/dashboard/",
          "/api/",
          "/login",
          "/register",
          "/forgot-password",
          "/hi/",
          "/es/",
          "/fr/",
          "/de/",
          "/ar/",
          "/pt/",
          "/ru/",
          "/zh/",
          "/ja/",
          "/id/",
          "/tr/",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
