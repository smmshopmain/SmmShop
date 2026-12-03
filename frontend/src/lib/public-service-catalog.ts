import { cache } from "react";
import { SERVICE_PLATFORMS, type ServicePlatformId } from "@/lib/service-platforms";

export type PublicCatalogService = {
  providerServiceId: string;
  name: string;
  category: string;
  type?: string;
  sellingRate: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function isServicePlatformId(value: string): value is ServicePlatformId {
  return SERVICE_PLATFORMS.some((platform) => platform.id === value);
}

function parseCatalogServices(value: unknown): PublicCatalogService[] {
  if (!Array.isArray(value)) {
    throw new Error("The public service catalog returned an invalid services list.");
  }

  return value.map((item, index) => {
    if (
      !isRecord(item)
      || typeof item.providerServiceId !== "string"
      || typeof item.name !== "string"
      || item.name.trim() === ""
      || typeof item.category !== "string"
      || item.category.trim() === ""
      || typeof item.sellingRate !== "number"
      || !Number.isFinite(item.sellingRate)
      || (item.type !== undefined && item.type !== null && typeof item.type !== "string")
    ) {
      throw new Error(`The public service catalog returned invalid data for item ${index}.`);
    }

    return {
      providerServiceId: item.providerServiceId,
      name: item.name,
      category: item.category,
      ...(typeof item.type === "string" ? { type: item.type } : {}),
      sellingRate: item.sellingRate,
    };
  });
}

export const getPublicPlatformServices = cache(async (
  platform: ServicePlatformId,
): Promise<PublicCatalogService[] | null> => {
  const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!apiBase) {
    console.error("Public service catalog unavailable: NEXT_PUBLIC_API_URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(
      `${apiBase}/api/services?platform=${encodeURIComponent(platform)}`,
      {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) {
      throw new Error(`Public service catalog request failed (HTTP ${response.status}).`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.data)) {
      throw new Error("The public service catalog returned an invalid response.");
    }

    return parseCatalogServices(payload.data.services);
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown service catalog request error.";
    console.error(`Public service catalog unavailable for ${platform}: ${reason}`);
    return null;
  }
});

export const getActiveServicePlatformIds = cache(async (): Promise<ServicePlatformId[] | null> => {
  const apiBase = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!apiBase) {
    console.error("Public service summary unavailable: NEXT_PUBLIC_API_URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(`${apiBase}/api/services/seo-summary`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new Error(`Public service summary request failed (HTTP ${response.status}).`);
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.data) || !Array.isArray(payload.data.platforms)) {
      throw new Error("The public service summary returned an invalid response.");
    }

    const ids = payload.data.platforms.map((item, index) => {
      if (
        !isRecord(item)
        || typeof item.id !== "string"
        || !isServicePlatformId(item.id)
        || typeof item.serviceCount !== "number"
        || !Number.isInteger(item.serviceCount)
        || item.serviceCount < 1
      ) {
        throw new Error(`The public service summary returned invalid data for item ${index}.`);
      }
      return item.id;
    });

    return [...new Set(ids)];
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown service summary request error.";
    console.error(`Public service summary unavailable: ${reason}`);
    return null;
  }
});
