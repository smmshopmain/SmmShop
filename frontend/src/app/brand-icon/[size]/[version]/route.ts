import { createElement } from "react";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { getPublicBrandSettings } from "@/lib/public-branding";

export const dynamic = "force-dynamic";

const supportedSizes = new Set([32, 180, 192, 512]);
const fallbackVersion = "default";

function iconUrl(request: NextRequest, size: number, version: string) {
  return new URL(`/brand-icon/${size}/${version}.png`, request.url);
}

function unavailable(message: string) {
  console.error(`Brand icon unavailable: ${message}`);
  return NextResponse.json(
    { error: "Brand icon is temporarily unavailable." },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ size: string; version: string }> },
) {
  try {
    const { size: sizeParam, version: versionParam } = await context.params;
    const size = Number(sizeParam);
    const version = versionParam.replace(/\.png$/i, "");
    if (!supportedSizes.has(size)) {
      return NextResponse.json({ error: "Unsupported icon size." }, { status: 404 });
    }
    if (version !== fallbackVersion && !/^[a-f\d-]+\.(?:jpg|png|webp)$/i.test(version)) {
      return NextResponse.json({ error: "Invalid icon version." }, { status: 404 });
    }

    const settings = await getPublicBrandSettings();
    const currentVersion = settings.brandLogoUrl ? settings.brandLogoUrl.split("/").at(-1)! : fallbackVersion;
    if (version !== currentVersion) {
      return NextResponse.redirect(iconUrl(request, size, currentVersion), {
        status: 307,
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (!settings.brandLogoUrl) {
      const initial = [...settings.brandName][0]?.toUpperCase() || "S";
      return new ImageResponse(
        createElement(
          "div",
          {
            style: {
              alignItems: "center",
              background: "#171717",
              borderRadius: size * 0.2,
              color: "#ffffff",
              display: "flex",
              fontSize: Math.round(size * 0.62),
              fontWeight: 700,
              height: "100%",
              justifyContent: "center",
              width: "100%",
            },
          },
          initial,
        ),
        {
          width: size,
          height: size,
          headers: { "Cache-Control": "public, max-age=31536000, immutable" },
        },
      );
    }

    const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
    if (!apiBase) throw new Error("NEXT_PUBLIC_API_URL is not configured.");
    const imageResponse = await fetch(`${apiBase}${settings.brandLogoUrl}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!imageResponse.ok) throw new Error(`Brand logo request failed (HTTP ${imageResponse.status}).`);

    const contentType = imageResponse.headers.get("content-type")?.split(";")[0].trim();
    if (!contentType || !["image/jpeg", "image/png", "image/webp"].includes(contentType)) {
      throw new Error("Brand logo has an unsupported image format.");
    }

    const imageData = Buffer.from(await imageResponse.arrayBuffer()).toString("base64");
    return new ImageResponse(
      createElement(
        "div",
        { style: { display: "flex", height: "100%", width: "100%" } },
        createElement("img", {
          src: `data:${contentType};base64,${imageData}`,
          style: { height: "100%", objectFit: "contain", width: "100%" },
        }),
      ),
      {
        width: size,
        height: size,
        headers: { "Cache-Control": "public, max-age=31536000, immutable" },
      },
    );
  } catch (error) {
    return unavailable(error instanceof Error ? error.message : "Unknown image generation error.");
  }
}
