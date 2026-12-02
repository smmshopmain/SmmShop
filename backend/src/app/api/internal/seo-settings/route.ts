import { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { fail, ok } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { getSettings } from "@/models";

export const dynamic = "force-dynamic";

function safeSecretEqual(left: string, right: string) {
  const leftDigest = createHmac("sha256", "smm-seo-internal").update(left).digest();
  const rightDigest = createHmac("sha256", "smm-seo-internal").update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export async function GET(request: NextRequest) {
  const secret = process.env.SEO_INTERNAL_SECRET?.trim() || process.env.CRON_SECRET?.trim();
  const provided = request.headers.get("x-seo-internal-secret")?.trim();
  if (!secret || !provided || !safeSecretEqual(secret, provided)) {
    return fail("Unauthorized", 401);
  }

  try {
    await dbConnect();
    const settings = await getSettings();
    return ok(settings.seo);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Unable to load SEO settings", 500);
  }
}
