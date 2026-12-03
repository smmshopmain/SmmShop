const brandLogoPattern = /^\/api\/uploads\/file\/brand-assets\/[a-f\d-]+\.(?:jpg|png|webp)$/i;

export type PublicBrandSettings = {
  brandName: string;
  brandLogoUrl: string;
};

export async function getPublicBrandSettings(): Promise<PublicBrandSettings> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!apiBase) throw new Error("NEXT_PUBLIC_API_URL is not configured.");

  const response = await fetch(`${apiBase}/api/settings`, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Public settings request failed (HTTP ${response.status}).`);

  const result = await response.json();
  const siteFooter = result?.ok === true ? result.data?.siteFooter : undefined;
  if (!siteFooter || typeof siteFooter !== "object" || Array.isArray(siteFooter)) {
    throw new Error("Public settings response did not contain brand information.");
  }

  const brandLogoUrl = siteFooter.brandLogoUrl;
  if (typeof brandLogoUrl !== "string" || (brandLogoUrl !== "" && !brandLogoPattern.test(brandLogoUrl))) {
    throw new Error("Public settings contained an invalid brand logo URL.");
  }

  return {
    brandName: typeof siteFooter.brandName === "string" && siteFooter.brandName.trim()
      ? siteFooter.brandName.trim()
      : "SMM Shop",
    brandLogoUrl,
  };
}
