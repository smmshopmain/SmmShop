import { cookies } from "next/headers";

export async function serverApiFetch(path: string, init?: RequestInit) {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  const cookieStore = await cookies();
  const token = cookieStore.get("smm_token")?.value;
  const headers = new Headers(init?.headers);
  if (token) headers.set("cookie", `smm_token=${token}`);

  return fetch(`${base}${path.startsWith("/") ? path : `/${path}`}`, {
    ...init,
    headers,
    cache: "no-store",
  });
}

export async function serverApiJson(path: string, init?: RequestInit) {
  const response = await serverApiFetch(path, init);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message ?? "Backend request failed");
  }
  if (result && result.ok === true && result.data && typeof result.data === "object" && !Array.isArray(result.data)) {
    return { ...result, ...result.data };
  }
  return result;
}

export async function serverSeoSettings() {
  const secret =
    process.env.SEO_INTERNAL_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim();
  if (!secret) {
    console.error("SEO metadata unavailable: configure SEO_INTERNAL_SECRET on the frontend server.");
    return null;
  }

  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!base) {
    console.error("SEO metadata unavailable: NEXT_PUBLIC_API_URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(`${base}/api/internal/seo-settings`, {
      headers: {
        "x-seo-internal-secret": secret,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Internal SEO settings request failed (HTTP ${response.status}).`);

    const result = await response.json();
    if (
      result?.ok !== true ||
      !result.data ||
      typeof result.data !== "object" ||
      Array.isArray(result.data)
    ) {
      throw new Error("Internal SEO settings returned an invalid response.");
    }

    return result.data as {
      defaultTitle?: string;
      defaultDescription?: string;
      socialImageUrl?: string;
      googleVerification?: string;
      indexPublicPages?: boolean;
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown server request error";
    console.error(`SEO metadata unavailable: ${reason}`);
    return null;
  }
}
