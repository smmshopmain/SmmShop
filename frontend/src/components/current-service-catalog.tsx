"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import type { PublicCatalogService } from "@/lib/public-service-catalog";
import type { ServicePlatformId } from "@/lib/service-platforms";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function parseServices(value: unknown): PublicCatalogService[] {
  if (!Array.isArray(value)) throw new Error("The service catalog returned an invalid list.");

  return value.map((item, index) => {
    if (
      !isRecord(item)
      || typeof item.providerServiceId !== "string"
      || typeof item.name !== "string"
      || !item.name.trim()
      || typeof item.category !== "string"
      || !item.category.trim()
      || typeof item.sellingRate !== "number"
      || !Number.isFinite(item.sellingRate)
    ) {
      throw new Error(`The service catalog returned invalid data for item ${index}.`);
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

export function CurrentServiceCatalog({
  platform,
  initialServices,
  unavailableMessage,
  refreshErrorMessage,
  title,
  availability,
}: {
  platform: ServicePlatformId;
  initialServices: PublicCatalogService[];
  unavailableMessage: string;
  refreshErrorMessage: string;
  title: string;
  availability: string;
}) {
  const [services, setServices] = useState(initialServices);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let refreshing = false;

    async function refreshCatalog() {
      if (refreshing) return;
      refreshing = true;
      try {
        const response = await apiFetch(
          `/api/services?platform=${encodeURIComponent(platform)}`,
          { cache: "no-store" },
        );
        const result: unknown = await response.json();
        if (!response.ok || !isRecord(result) || result.ok !== true || !isRecord(result.data)) {
          throw new Error("The service catalog refresh request failed.");
        }

        const latestServices = parseServices(result.data.services);
        if (active) {
          setServices(latestServices);
          setRefreshFailed(false);
        }
      } catch (error) {
        console.error(`Unable to refresh the ${platform} service catalog.`, error);
        if (active) setRefreshFailed(true);
      } finally {
        refreshing = false;
      }
    }

    void refreshCatalog();
    const intervalId = window.setInterval(refreshCatalog, 60_000);
    window.addEventListener("focus", refreshCatalog);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshCatalog);
    };
  }, [platform]);

  return (
    <section aria-labelledby="live-catalog-title" className="service-page-surface mt-10 rounded-[1.75rem] border p-6 shadow-sm sm:p-8">
      <div className="mb-5">
        <h2 id="live-catalog-title" className="service-page-heading text-2xl font-extrabold tracking-tight">
          {title}
        </h2>
        <p className="service-page-muted mt-2 text-sm leading-6">{availability}</p>
      </div>
      {services.length > 0 ? (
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
      ) : (
        <p role="status" className="service-page-muted text-sm">{unavailableMessage}</p>
      )}
      {refreshFailed && (
        <p role="status" className="service-page-muted mt-4 text-sm">{refreshErrorMessage}</p>
      )}
    </section>
  );
}
