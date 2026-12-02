import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, ok, requireAdmin } from "@/lib/api";
import { dbConnect } from "@/lib/db";
import { DEFAULT_ENABLED_LOADING_ANIMATIONS, LOADING_ANIMATION_IDS } from "@/lib/loading-animations";
import {
  DEFAULT_DEVELOPER_CREDIT,
  DEFAULT_EMAIL_MANAGEMENT_SETTINGS,
  DEFAULT_SITE_FOOTER,
  DEFAULT_SUPPORT_SETTINGS,
  AuditLog,
  getSettings,
  Setting,
} from "@/models";

const schema = z.object({
  key: z.enum(["api", "appearance", "pricing", "deposits", "provider", "auth", "email", "support", "referrals", "developerCredit", "siteFooter", "ai", "catalogSync", "seo"]),
  value: z.record(z.string(), z.unknown()),
});

const apiSettingsSchema = z.object({
  enabled: z.boolean(),
  standardEnabled: z.boolean(),
  restEnabled: z.boolean(),
  maxKeysPerUser: z.number().int().min(1).max(20),
  requestsPerMinute: z.number().int().min(1).max(10000),
  discountEnabled: z.boolean(),
  discountPercent: z.number().min(0).max(100),
  allowUserDiscountOverrides: z.boolean(),
  manualSyncEnabled: z.boolean(),
  autoSyncEnabled: z.boolean(),
  minimumSyncIntervalMinutes: z.number().int().min(5).max(10080),
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.string().trim().min(1).max(300),
  enforceIpAllowlist: z.boolean(),
  providerTimeoutMs: z.number().int().min(1000).max(60000),
  requireVersionHeader: z.boolean(),
});

const appearanceSchema = z.object({
  designPreset: z.enum(["default", "studio", "orbit", "atelier", "pulse", "midnight", "meridian", "sage", "ledger"]).default("default"),
  animationsEnabled: z.boolean(),
  entranceEnabled: z.boolean(),
  floatingEnabled: z.boolean(),
  hoverEnabled: z.boolean(),
  animationColor: z.string().regex(/^#[\da-fA-F]{6}$/),
  animationSpeed: z.number().min(0.5).max(2),
  loadingAnimationsEnabled: z.boolean().default(true),
  loadingAnimationMode: z.enum(["random", "specific"]).default("random"),
  selectedLoadingAnimation: z.enum(LOADING_ANIMATION_IDS).default(LOADING_ANIMATION_IDS[0]),
  enabledLoadingAnimations: z.array(z.enum(LOADING_ANIMATION_IDS)).default(DEFAULT_ENABLED_LOADING_ANIMATIONS),
}).superRefine((appearance, context) => {
  if (appearance.animationsEnabled && appearance.loadingAnimationsEnabled && appearance.enabledLoadingAnimations.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["enabledLoadingAnimations"],
      message: "Enable at least one loading animation, or turn loading animations off.",
    });
  }
  if (
    appearance.animationsEnabled
    && appearance.loadingAnimationsEnabled
    && appearance.loadingAnimationMode === "specific"
    && !appearance.enabledLoadingAnimations.includes(appearance.selectedLoadingAnimation)
  ) {
    context.addIssue({
      code: "custom",
      path: ["selectedLoadingAnimation"],
      message: "The selected loading animation must be enabled.",
    });
  }
});

const emailTemplateSchema = z.object({
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
});

const emailSettingsSchema = z.object({
  brandName: z.string().trim().min(1).max(60),
  primaryColor: z.string().regex(/^#[\da-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[\da-fA-F]{6}$/),
  templates: z.object({
    registrationOtp: emailTemplateSchema,
    forgotPasswordOtp: emailTemplateSchema,
    verificationOtp: emailTemplateSchema,
    welcome: emailTemplateSchema.extend({ headline: z.string().trim().min(1).max(160) }),
  }),
});

const supportSettingsSchema = z.object({
  welcomeMessage: z.string().trim().min(1).max(2000),
  closeMessage: z.string().trim().min(1).max(2000),
});

const developerCreditSchema = z.object({
  enabled: z.boolean(),
  label: z.string().trim().min(1).max(40),
  name: z.string().trim().max(80),
  url: z.string().trim().max(2048),
}).superRefine((credit, context) => {
  if (!credit.enabled) return;
  if (!credit.name) {
    context.addIssue({
      code: "custom",
      path: ["name"],
      message: "Enter a developer or agency name before enabling the footer credit.",
    });
  }
  if (credit.url) {
    try {
      const url = new URL(credit.url);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Unsupported link protocol.");
    } catch {
      context.addIssue({
        code: "custom",
        path: ["url"],
        message: "Enter a valid http or https URL.",
      });
    }
  }
});

const footerLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  href: z.string().trim().min(1).max(2048),
});

function isSafeFooterHref(value: string) {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const siteFooterSchema = z.object({
  enabled: z.boolean(),
  brandName: z.string().trim().min(1).max(80),
  brandLogoUrl: z.string().regex(/^$|^\/api\/uploads\/file\/brand-assets\/[a-f\d-]+\.(?:jpg|png|webp)$/i),
  tagline: z.string().trim().max(160),
  description: z.string().trim().max(500),
  quickLinksTitle: z.string().trim().min(1).max(40),
  quickLinks: z.array(footerLinkSchema).max(8),
  supportLinksTitle: z.string().trim().min(1).max(40),
  supportLinks: z.array(footerLinkSchema).max(8),
  contactTitle: z.string().trim().min(1).max(40),
  contactEmail: z.union([z.literal(""), z.string().trim().email().max(254)]),
  contactPhone: z.string().trim().max(40),
  whatsappUrl: z.string().trim().max(2048),
  address: z.string().trim().max(250),
  businessHours: z.string().trim().max(120),
  copyrightText: z.string().trim().max(120),
}).superRefine((footer, context) => {
  for (const [group, links] of [
    ["quickLinks", footer.quickLinks],
    ["supportLinks", footer.supportLinks],
  ] as const) {
    links.forEach((link, index) => {
      if (!isSafeFooterHref(link.href)) {
        context.addIssue({
          code: "custom",
          path: [group, index, "href"],
          message: "Links must be a site path or a valid http/https URL.",
        });
      }
    });
  }
  if (footer.whatsappUrl && !isSafeFooterHref(footer.whatsappUrl)) {
    context.addIssue({
      code: "custom",
      path: ["whatsappUrl"],
      message: "WhatsApp link must be a valid http/https URL.",
    });
  }
});

const aiSettingsSchema = z.object({
  enabled: z.boolean(),
  actionMode: z.enum(["preview_confirm", "admin_direct", "direct_all"]),
});

const catalogSyncSettingsSchema = z.object({
  dailyRefreshEnabled: z.boolean(),
  dailyRefreshTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Enter a valid daily time."),
});

const seoSettingsSchema = z.object({
  defaultTitle: z.string().trim().min(1).max(70),
  defaultDescription: z.string().trim().min(1).max(160),
  socialImageUrl: z.string().trim().max(2048),
  googleVerification: z.string().trim().max(200).refine(
    (value) => value === "" || (/^[^\s<>"'&]+$/.test(value)),
    "Enter only the content value from the Google meta tag, not the full HTML.",
  ),
  indexPublicPages: z.boolean(),
}).superRefine((seo, context) => {
  if (!seo.socialImageUrl) return;
  try {
    const url = new URL(seo.socialImageUrl);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error();
  } catch {
    context.addIssue({
      code: "custom",
      path: ["socialImageUrl"],
      message: "Social image must be a valid http or https URL.",
    });
  }
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function hasPaymentDetail(value: unknown) {
  return isRecord(value) && Object.values(value).some((entry) => String(entry ?? "").trim() !== "");
}

function nonNegativeSetting(value: unknown, label: string, maximum = Number.MAX_SAFE_INTEGER) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > maximum) {
    throw new Error(`${label} must be a number between 0 and ${maximum}.`);
  }
  return parsed;
}

function mergeSettingsValue(key: string, existingValue: unknown, nextValue: Record<string, unknown>) {
  if (!isRecord(existingValue)) return nextValue;

  const merged: Record<string, unknown> = { ...existingValue, ...nextValue };
  if (key !== "deposits") return merged;

  const existingPayment = isRecord(existingValue.payment) ? existingValue.payment : {};
  const nextPayment = isRecord(nextValue.payment) ? nextValue.payment : null;
  if (!nextPayment) return merged;

  merged.payment =
    hasPaymentDetail(existingPayment) && !hasPaymentDetail(nextPayment)
      ? existingPayment
      : { ...existingPayment, ...nextPayment };
  return merged;
}

function normalizeSettingsValue(key: string, value: Record<string, unknown>) {
  if (key === "api") return apiSettingsSchema.parse(value);

  if (key === "auth") {
    if (
      value.googleEnabled === true &&
      (!process.env.GOOGLE_CLIENT_ID?.trim() ||
        !process.env.GOOGLE_CLIENT_SECRET?.trim() ||
        !process.env.APP_BASE_URL?.trim())
    ) {
      throw new Error("Configure Google OAuth credentials and APP_BASE_URL in the backend environment first.");
    }
    return { googleEnabled: value.googleEnabled === true };
  }

  if (key === "email") {
    const emailSettings = emailSettingsSchema.parse({
      ...DEFAULT_EMAIL_MANAGEMENT_SETTINGS,
      ...value,
      templates: {
        ...DEFAULT_EMAIL_MANAGEMENT_SETTINGS.templates,
        ...(isRecord(value.templates) ? value.templates : {}),
      },
    });
    return {
      ...emailSettings,
      primaryColor: emailSettings.primaryColor.toLowerCase(),
      accentColor: emailSettings.accentColor.toLowerCase(),
    };
  }

  if (key === "support") {
    return supportSettingsSchema.parse({
      ...DEFAULT_SUPPORT_SETTINGS,
      ...value,
    });
  }

  if (key === "developerCredit") {
    return developerCreditSchema.parse({
      ...DEFAULT_DEVELOPER_CREDIT,
      ...value,
    });
  }

  if (key === "siteFooter") {
    return siteFooterSchema.parse({
      ...DEFAULT_SITE_FOOTER,
      ...value,
    });
  }

  if (key === "ai") {
    const aiSettings = aiSettingsSchema.parse(value);
    if (aiSettings.enabled && !process.env.VELONA_API_KEY?.trim()) {
      throw new Error("Set VELONA_API_KEY in the backend environment before enabling the AI assistant.");
    }
    return aiSettings;
  }

  if (key === "catalogSync") return catalogSyncSettingsSchema.parse(value);
  if (key === "seo") return seoSettingsSchema.parse(value);

  if (key === "appearance") {
    const appearance = appearanceSchema.parse(value);
    return {
      ...appearance,
      animationColor: appearance.animationColor.toLowerCase(),
    };
  }

  if (key === "referrals") {
    const normalized: Record<string, unknown> = {};
    if (value.enabled !== undefined) {
      if (typeof value.enabled !== "boolean") throw new Error("Referral system enabled must be true or false.");
      normalized.enabled = value.enabled;
    }
    if (value.commissionPercent !== undefined) {
      normalized.commissionPercent = nonNegativeSetting(value.commissionPercent, "Referral commission percentage", 100);
    }
    if (value.commissionAmount !== undefined) {
      normalized.commissionAmount = nonNegativeSetting(value.commissionAmount, "Referral reward amount");
    }
    if (value.minimumReferredWalletAddAmount !== undefined) {
      normalized.minimumReferredWalletAddAmount = nonNegativeSetting(
        value.minimumReferredWalletAddAmount,
        "Minimum referred wallet top-up for bonus",
      );
    }
    return normalized;
  }

  if (key === "provider") {
    return value.lowBalanceThreshold === undefined
      ? {}
      : {
          lowBalanceThreshold: nonNegativeSetting(value.lowBalanceThreshold, "Low provider balance alert threshold"),
        };
  }

  if (key !== "deposits") return value;

  return {
    ...value,
    ...(value.minimumWalletAddAmount === undefined
      ? {}
      : {
          minimumWalletAddAmount: nonNegativeSetting(value.minimumWalletAddAmount, "Minimum wallet top-up amount"),
        }),
  };
}

export async function GET() {
  try {
    await requireAdmin();
    await dbConnect();
    const settings = await getSettings();
    return ok({
      ...settings,
      ai: {
        ...settings.ai,
        keyConfigured: Boolean(process.env.VELONA_API_KEY?.trim()),
      },
      auth: {
        ...settings.auth,
        googleConfigured:
          Boolean(process.env.GOOGLE_CLIENT_ID?.trim()) &&
          Boolean(process.env.GOOGLE_CLIENT_SECRET?.trim()) &&
          Boolean(process.env.APP_BASE_URL?.trim()),
      },
    });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Unable to load settings", 403);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { auth } = await requireAdmin();
    await dbConnect();
    const input = schema.parse(await request.json());
    const existing = await Setting.findOne({ key: input.key }).lean();
    const value = mergeSettingsValue(input.key, existing?.value, normalizeSettingsValue(input.key, input.value));
    const setting = await Setting.findOneAndUpdate(
      { key: input.key },
      { value },
      { upsert: true, new: true },
    );
    if (input.key === "api") {
      await AuditLog.create({
        actor: auth.id,
        action: "api.settings.update",
        entity: "Setting",
        entityId: "api",
        before: existing?.value ?? null,
        after: value,
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
        userAgent: request.headers.get("user-agent") ?? undefined,
      });
    }
    if (input.key === "deposits") {
      revalidatePath("/api/payment-details");
    }
    if (input.key === "seo") {
      revalidatePath("/");
      revalidatePath("/en");
      revalidatePath("/en", "page");
    }
    return ok({ setting });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Unable to save settings");
  }
}
