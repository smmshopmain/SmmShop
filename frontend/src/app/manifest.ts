import type { MetadataRoute } from "next";
import { getPublicBrandSettings } from "@/lib/public-branding";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getPublicBrandSettings();
  const iconVersion = settings.brandLogoUrl ? settings.brandLogoUrl.split("/").at(-1)! : "default";

  return {
    name: settings.brandName,
    short_name: settings.brandName,
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#171717",
    icons: [
      { src: `/brand-icon/192/${iconVersion}.png`, sizes: "192x192", type: "image/png" },
      {
        src: `/brand-icon/512/${iconVersion}.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
