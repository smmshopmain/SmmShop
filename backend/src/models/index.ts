import mongoose, { Schema, model, models } from "mongoose";
import {
  DEFAULT_VERIFICATION_SCHEDULE,
  DEPOSIT_STATUSES,
  ORDER_STATUSES,
  REFILL_STATUSES,
} from "@/lib/constants";
import { DEFAULT_ENABLED_LOADING_ANIMATIONS, LOADING_ANIMATION_IDS } from "@/lib/loading-animations";
import { generateReferralCode } from "@/lib/referral-code";

const money = { type: Number, default: 0, min: 0 };

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    googleSub: { type: String, unique: true, sparse: true, index: true },
    phone: { type: String, unique: true, sparse: true, trim: true },
    passwordHash: { type: String, required: true },
    marketingUnsubscribed: { type: Boolean, default: false, index: true },
    marketingUnsubscribedAt: Date,
    role: { type: String, enum: ["user", "staff", "secondary_admin", "admin"], default: "user", index: true },
    walletBalance: money,
    referralCode: { type: String, unique: true, sparse: true, index: true, default: generateReferralCode },
    referredBy: { type: Schema.Types.ObjectId, ref: "User" },
    referralEarnings: money,
    isBanned: { type: Boolean, default: false },
    walletFrozen: { type: Boolean, default: false },
    apiAccessEnabled: { type: Boolean, default: true, index: true },
    apiDiscountPercent: { type: Number, min: 0, max: 100 },
    apiAllowedIps: { type: [String], default: [] },
    apiAutoSyncEnabled: { type: Boolean, default: false },
    apiSyncIntervalMinutes: { type: Number, default: 60, min: 5, max: 10080 },
    apiLastSyncAt: Date,
    apiSyncLockUntil: Date,
    lastLoginAt: Date,
    activeSessionId: String,
    loginHistory: [
      {
        loggedInAt: { type: Date, required: true },
        device: { type: String, required: true },
        location: { type: String, required: true },
      },
    ],
    passwordResetTokenHash: String,
    passwordResetExpiresAt: Date,
    passwordResetAttempts: { type: Number, default: 0 },
    emailChangeNewEmail: { type: String, lowercase: true, trim: true },
    emailChangeTokenHash: String,
    emailChangeExpiresAt: Date,
    emailChangeAttempts: { type: Number, default: 0 },
    phoneChangeNewPhone: { type: String, trim: true },
    phoneChangeTokenHash: String,
    phoneChangeExpiresAt: Date,
    phoneChangeAttempts: { type: Number, default: 0 },
    passwordChangeTokenHash: String,
    passwordChangeExpiresAt: Date,
    wishlistServices: [{ type: Schema.Types.ObjectId, ref: "Service" }],
    passwordChangeAttempts: { type: Number, default: 0 },
    preferredLanguage: { type: String, enum: ["en", "hi", "es", "fr", "de", "ar", "pt", "ru", "zh", "ja", "id", "tr"], default: "en" },
    automaticLanguageDetection: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const PendingRegistrationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    referralCode: { type: String, trim: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    attempts: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

const WalletTransactionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: {
      type: String,
      enum: ["credit", "debit", "refund", "deposit", "admin_adjustment", "referral", "promo"],
      required: true,
    },
    amount: { type: Number, required: true },
    balanceBefore: { type: Number, required: true },
    balanceAfter: { type: Number, required: true },
    source: { type: String, required: true },
    reference: String,
    note: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
WalletTransactionSchema.index({ user: 1, createdAt: -1 });
WalletTransactionSchema.index({ reference: 1, type: 1 });

const DepositSchema = new Schema(
  {
    depositId: { type: String, unique: true, sparse: true, index: true, trim: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    utr: { type: String, required: true, trim: true },
    proofUrl: String,
    status: { type: String, enum: DEPOSIT_STATUSES, default: "Pending", index: true },
    mode: { type: String, enum: ["manual", "automatic"], default: "manual" },
    verificationStartTime: String,
    verificationEndTime: String,
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    adminAction: { type: String, enum: ["telegram_approve", "telegram_reject", "web_approve", "web_reject"] },
    adminTelegramId: String,
    reviewedAt: Date,
    rejectionReason: String,
  },
  { timestamps: true },
);

const ProviderSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    apiUrl: { type: String, required: true, trim: true },
    apiKey: { type: String, required: true },
    username: { type: String, trim: true },
    enabled: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 1, index: true },
    balance: money,
    balanceCurrency: String,
    lastBalanceSyncAt: Date,
    lowBalanceAlertSentAt: Date,
    lowBalanceAlertThreshold: Number,
    lastServiceSyncAt: Date,
    serviceCache: {
      lastFetchedAt: Date,
      serviceCount: Number,
      raw: Schema.Types.Mixed,
    },
    lastError: String,
  },
  { timestamps: true },
);
ProviderSchema.index({ apiUrl: 1, apiKey: 1 }, { unique: true });

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, index: true },
    providers: [{ type: Schema.Types.ObjectId, ref: "Provider" }],
    active: { type: Boolean, default: true, index: true },
    serviceCount: { type: Number, default: 0, min: 0 },
    lastSyncedAt: Date,
    providerData: Schema.Types.Mixed,
  },
  { timestamps: true },
);

const ServiceSchema = new Schema(
  {
    provider: { type: Schema.Types.ObjectId, ref: "Provider", required: true, index: true },
    providerServiceId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, index: "text" },
    categoryRef: { type: Schema.Types.ObjectId, ref: "Category", index: true },
    category: { type: String, required: true, index: true },
    type: String,
    providerRate: { type: Number, required: true },
    sellingRate: { type: Number, required: true },
    min: { type: Number, default: 1 },
    max: { type: Number, default: 100000 },
    refill: { type: Boolean, default: false },
    cancel: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
    marginPercent: Number,
    lastSyncedAt: Date,
    providerData: Schema.Types.Mixed,
  },
  { timestamps: true },
);
ServiceSchema.index({ provider: 1, providerServiceId: 1 }, { unique: true });

const OrderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    provider: { type: Schema.Types.ObjectId, ref: "Provider", required: true, index: true },
    providerOrderId: { type: String, index: true },
    link: { type: String, required: true, trim: true },
    queueKey: { type: String, index: true },
    quantity: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ORDER_STATUSES, default: "Pending", index: true },
    providerCost: { type: Number, required: true },
    providerCharge: Number,
    sellingPrice: { type: Number, required: true },
    promoCode: String,
    promoDiscount: money,
    profit: { type: Number, required: true },
    startCount: Number,
    remains: Number,
    warningAcceptedAt: { type: Date, required: true },
    lastStatusSyncAt: Date,
    apiStatusAttemptAt: Date,
    adminCompletedAt: Date,
    adminReverifiedAt: Date,
    providerResponse: Schema.Types.Mixed,
    source: { type: String, enum: ["website", "api"], default: "website", index: true },
    apiKey: { type: Schema.Types.ObjectId, ref: "ApiKey" },
    apiPricingSnapshot: {
      baseRate: Number,
      discountPercent: Number,
      finalRate: Number,
      quantity: Number,
    },
  },
  { timestamps: true },
);
OrderSchema.index({ queueKey: 1, status: 1, createdAt: 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ user: 1, createdAt: -1 });
OrderSchema.index({ user: 1, status: 1, createdAt: -1 });
OrderSchema.index({ user: 1, source: 1, createdAt: -1 });

const OrderQueueSchema = new Schema(
  {
    queueKey: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    activeOrder: { type: Schema.Types.ObjectId, ref: "Order" },
    lockedUntil: { type: Date, default: () => new Date(0) },
  },
  { timestamps: true },
);

const RefillSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    provider: { type: Schema.Types.ObjectId, ref: "Provider", required: true },
    providerRefillId: String,
    status: { type: String, enum: REFILL_STATUSES, default: "Pending", index: true },
    lastStatusSyncAt: Date,
    providerResponse: Schema.Types.Mixed,
  },
  { timestamps: true },
);

const TicketSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    subject: { type: String, required: true },
    category: {
      type: String,
      enum: ["account", "order", "payment", "technical", "other"],
      default: "other",
      index: true,
    },
    status: { type: String, enum: ["Open", "Answered", "Closed"], default: "Open", index: true },
    priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
    messages: [
      {
        sender: { type: Schema.Types.ObjectId, ref: "User" },
        body: { type: String, required: true },
        isAdmin: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const PromoCodeSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: { type: String, enum: ["percent", "fixed"], default: "percent" },
    discountValue: { type: Number, required: true },
    maxUses: Number,
    usedCount: { type: Number, default: 0 },
    minOrderAmount: money,
    active: { type: Boolean, default: true },
    expiresAt: Date,
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const ReferralSchema = new Schema(
  {
    referrer: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    referredUser: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    earnings: money,
    status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
  },
  { timestamps: true },
);

const SettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

const EmailCampaignSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    kind: { type: String, enum: ["announcement", "advertisement"], required: true },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    greeting: { type: String, trim: true, maxlength: 200, default: "Hello {{name}}," },
    body: { type: String, required: true, maxlength: 10000 },
    primaryColor: { type: String, match: /^#[\da-f]{6}$/i },
    accentColor: { type: String, match: /^#[\da-f]{6}$/i },
    banner: {
      presetId: { type: String, maxlength: 40, default: null },
      imageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
      backgroundImageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
      backgroundColor: { type: String, trim: true, maxlength: 7, default: "" },
    },
    calendarEventKey: { type: String, trim: true, maxlength: 280 },
    services: {
      type: [{
        serviceId: { type: String, required: true },
        name: { type: String, required: true, maxlength: 200 },
        category: { type: String, required: true, maxlength: 120 },
        platform: { type: String, required: true, maxlength: 40 },
        country: { type: String, maxlength: 80, default: "" },
        sellingRate: { type: Number, required: true, min: 0 },
        type: { type: String, maxlength: 120 },
        min: { type: Number, min: 0 },
        max: { type: Number, min: 0 },
      }],
      default: [],
    },
    includeUnsubscribed: { type: Boolean, default: false },
    audienceMode: { type: String, enum: ["all", "selected"], default: "all" },
    recipientUserIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    scheduledAt: { type: Date, required: true, index: true },
    recipientCutoffAt: { type: Date, required: true },
    cursor: { type: Schema.Types.ObjectId },
    status: {
      type: String,
      enum: ["scheduled", "queued", "sending", "sent", "partial", "failed"],
      default: "queued",
      index: true,
    },
    recipientCount: { type: Number, default: 0, min: 0 },
    sentCount: { type: Number, default: 0, min: 0 },
    failedCount: { type: Number, default: 0, min: 0 },
    lockUntil: Date,
    lastError: String,
    bannerCleanupError: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
  },
  { timestamps: true },
);
EmailCampaignSchema.index({ status: 1, scheduledAt: 1, lockUntil: 1 });
EmailCampaignSchema.index(
  { calendarEventKey: 1 },
  { unique: true, partialFilterExpression: { calendarEventKey: { $type: "string" } } },
);

const SitePopupSchema = new Schema(
  {
    title: { type: String, trim: true, maxlength: 120, default: "" },
    kind: { type: String, enum: ["announcement", "advertisement"], required: true },
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    emoji: { type: String, trim: true, maxlength: 16, default: "✨" },
    imageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    mobileImageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    desktopImageUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    linkType: { type: String, enum: ["none", "internal", "external"], default: "none" },
    linkHref: { type: String, trim: true, maxlength: 2048, default: "" },
    linkLabel: { type: String, trim: true, maxlength: 60, default: "" },
    startsAt: { type: Date, required: true, index: true },
    expiresAt: { type: Date, required: true, index: true },
    calendarEventKey: { type: String, trim: true, maxlength: 280, default: "" },
    autoCloseAfterSeconds: { type: Number, min: 0, max: 3600, default: 0 },
    slideshowGroupId: { type: String, trim: true, default: "", index: true },
    showOnEveryRefresh: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
  },
  { timestamps: true },
);
SitePopupSchema.index({ active: 1, startsAt: 1, expiresAt: 1 });

const MarketingCalendarEventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: "" },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    category: { type: String, enum: ["festival", "promotion", "announcement", "other"], default: "other" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", index: true },
  },
  { timestamps: true },
);
MarketingCalendarEventSchema.index({ date: 1, createdAt: -1 });

const MarketingCalendarScheduleItemSchema = new Schema({
  calendarEventKey: { type: String, required: true, maxlength: 280 },
  eventId: { type: String, required: true, maxlength: 240 },
  source: { type: String, enum: ["admin", "google"], required: true },
  title: { type: String, required: true, maxlength: 120 },
  description: { type: String, maxlength: 1000, default: "" },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  category: { type: String, enum: ["festival", "promotion", "announcement", "other"], required: true },
  status: {
    type: String,
    enum: [
      "queued",
      "drafting",
      "draft_ready",
      "generating_banner",
      "banner_ready",
      "campaign_ready",
      "scheduling",
      "scheduled",
      "skipped",
      "failed",
    ],
    default: "queued",
  },
  draft: { type: Schema.Types.Mixed },
  bannerImageUrl: { type: String, trim: true, maxlength: 500, default: "" },
  error: { type: String, maxlength: 1000, default: "" },
  campaignId: { type: Schema.Types.ObjectId, ref: "EmailCampaign" },
});

const MarketingCalendarScheduleRunSchema = new Schema(
  {
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    endDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    instructions: { type: String, trim: true, maxlength: 2000, default: "" },
    brandName: { type: String, trim: true, maxlength: 60, required: true },
    generateBanner: { type: Boolean, default: false },
    status: { type: String, enum: ["queued", "processing", "completed", "partial", "failed"], default: "queued", index: true },
    lockUntil: Date,
    items: { type: [MarketingCalendarScheduleItemSchema], default: [] },
  },
  { timestamps: true },
);
MarketingCalendarScheduleRunSchema.index({ status: 1, lockUntil: 1, createdAt: 1 });

const uploadedFileFolders = ["deposit-proofs", "payment-qr", "campaign-banners", "popup-images", "brand-assets"] as const;
const UploadedFileSchema = new Schema(
  {
    folder: { type: String, enum: uploadedFileFolders, required: true, index: true },
    fileName: { type: String, required: true, trim: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true, min: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
UploadedFileSchema.index({ folder: 1, fileName: 1 }, { unique: true });

const AuditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    action: { type: String, required: true, index: true },
    entity: String,
    entityId: String,
    before: Schema.Types.Mixed,
    after: Schema.Types.Mixed,
    ip: String,
    userAgent: String,
  },
  { timestamps: true },
);

const ProviderLogSchema = new Schema(
  {
    provider: { type: Schema.Types.ObjectId, ref: "Provider", index: true },
    level: { type: String, enum: ["info", "warning", "error"], default: "info", index: true },
    scope: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    message: { type: String, required: true },
    details: Schema.Types.Mixed,
  },
  { timestamps: true },
);

const SyncStatusSchema = new Schema(
  {
    taskType: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: ["pending", "running", "completed", "failed"], default: "pending", index: true },
    message: String,
    total: { type: Number, default: 0, min: 0 },
    processed: { type: Number, default: 0, min: 0 },
    details: Schema.Types.Mixed,
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true },
);

const CatalogRefreshScheduleRunSchema = new Schema(
  {
    localDate: { type: String, required: true, unique: true, index: true },
    scheduledTime: { type: String, required: true },
    status: { type: String, enum: ["running", "completed", "failed"], required: true, index: true },
    message: { type: String, required: true },
    startedAt: { type: Date, required: true },
    finishedAt: Date,
  },
  { timestamps: true },
);

const CatalogChangeEventSchema = new Schema(
  {
    providerServiceId: { type: String, required: true, index: true },
    serviceName: { type: String, required: true },
    changeType: { type: String, enum: ["new", "updated", "deactivated"], required: true, index: true },
    changes: {
      type: [{
        field: { type: String, required: true },
        previous: Schema.Types.Mixed,
        current: Schema.Types.Mixed,
      }],
      default: [],
    },
    readBy: { type: [String], default: [], index: true },
  },
  { timestamps: true },
);
CatalogChangeEventSchema.index({ _id: -1, readBy: 1 });

const NotificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    channel: { type: String, enum: ["in_app", "telegram", "email"], default: "in_app" },
    title: { type: String, required: true },
    body: String,
    readAt: Date,
  },
  { timestamps: true },
);

const RateLimitSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    count: { type: Number, default: 0 },
    resetAt: { type: Date, required: true },
  },
  { timestamps: true },
);
RateLimitSchema.index({ resetAt: 1 }, { expireAfterSeconds: 0 });

const ApiKeySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    prefix: { type: String, required: true, index: true },
    secretHash: { type: String, required: true, unique: true },
    encryptedSecret: String,
    revokedAt: { type: Date, default: null, index: true },
    lastUsedAt: Date,
    lastUsedIp: String,
  },
  { timestamps: true },
);
ApiKeySchema.index({ user: 1, createdAt: -1 });

const ApiRequestLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    apiKey: { type: Schema.Types.ObjectId, ref: "ApiKey", index: true },
    endpoint: { type: String, required: true, maxlength: 160 },
    action: { type: String, maxlength: 60 },
    success: { type: Boolean, required: true, index: true },
    statusCode: { type: Number, required: true },
    errorCode: { type: String, maxlength: 60 },
    durationMs: { type: Number, required: true, min: 0 },
    ip: { type: String, maxlength: 64 },
  },
  { timestamps: true },
);
ApiRequestLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });
ApiRequestLogSchema.index({ user: 1, createdAt: -1 });

const ApiServiceMappingSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    externalId: { type: String, required: true, trim: true, maxlength: 80 },
    status: { type: String, enum: ["active", "unavailable"], default: "active", index: true },
    importedAt: { type: Date, required: true, default: Date.now },
    lastSyncedAt: Date,
  },
  { timestamps: true },
);
ApiServiceMappingSchema.index({ user: 1, service: 1 }, { unique: true });
ApiServiceMappingSchema.index({ user: 1, externalId: 1 }, { unique: true });

const ApiIdempotencySchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    key: { type: String, required: true, maxlength: 120 },
    requestHash: { type: String, required: true },
    status: { type: String, enum: ["processing", "completed", "failed"], default: "processing", index: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);
ApiIdempotencySchema.index({ user: 1, key: 1 }, { unique: true });

const AIAssistantActionSchema = new Schema(
  {
    owner: { type: String, required: true, index: true },
    name: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: ["pending", "running", "completed", "failed"], default: "pending", index: true },
    result: String,
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

const AIAssistantConversationMessageSchema = new Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 8000 },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const AIAssistantConversationSchema = new Schema(
  {
    owner: { type: String, required: true },
    scope: { type: String, enum: ["user", "admin"], required: true },
    messages: { type: [AIAssistantConversationMessageSchema], default: [] },
  },
  { timestamps: true },
);
AIAssistantConversationSchema.index({ owner: 1, scope: 1 }, { unique: true });

const AIAssistantChatSchema = new Schema(
  {
    owner: { type: String, required: true },
    scope: { type: String, enum: ["user", "admin"], required: true },
    title: { type: String, required: true, maxlength: 80, default: "New chat" },
    creationRequestId: { type: String, maxlength: 36 },
    messageCount: { type: Number, required: true, min: 0, default: 0 },
    messages: { type: [AIAssistantConversationMessageSchema], default: [] },
  },
  { timestamps: true },
);
AIAssistantChatSchema.index({ owner: 1, scope: 1, updatedAt: -1 });
AIAssistantChatSchema.index(
  { owner: 1, scope: 1, creationRequestId: 1 },
  { unique: true, partialFilterExpression: { creationRequestId: { $type: "string" } } },
);

export const User = models.User || model("User", UserSchema);
export const PendingRegistration =
  models.PendingRegistration || model("PendingRegistration", PendingRegistrationSchema);
export const WalletTransaction =
  models.WalletTransaction || model("WalletTransaction", WalletTransactionSchema);
export const Deposit = models.Deposit || model("Deposit", DepositSchema);
export const Order = models.Order || model("Order", OrderSchema);
export const OrderQueue = models.OrderQueue || model("OrderQueue", OrderQueueSchema);
export const Refill = models.Refill || model("Refill", RefillSchema);
export const Service = models.Service || model("Service", ServiceSchema);
export const Category = models.Category || model("Category", CategorySchema);
export const Provider = models.Provider || model("Provider", ProviderSchema);
export const Ticket = models.Ticket || model("Ticket", TicketSchema);
export const PromoCode = models.PromoCode || model("PromoCode", PromoCodeSchema);
export const Referral = models.Referral || model("Referral", ReferralSchema);
export const Setting = models.Setting || model("Setting", SettingsSchema);
export const EmailCampaign = models.EmailCampaign || model("EmailCampaign", EmailCampaignSchema);
export const SitePopup = models.SitePopup || model("SitePopup", SitePopupSchema);
export const MarketingCalendarEvent =
  models.MarketingCalendarEvent || model("MarketingCalendarEvent", MarketingCalendarEventSchema);
export const MarketingCalendarScheduleRun =
  models.MarketingCalendarScheduleRun || model("MarketingCalendarScheduleRun", MarketingCalendarScheduleRunSchema);
const existingUploadedFile = models.UploadedFile;
if (existingUploadedFile) {
  const folderPath = existingUploadedFile.schema.path("folder") as Schema.Types.String & {
    options: { enum?: string[] };
  };
  const missingFolders = uploadedFileFolders.filter((folder) => !folderPath.options.enum?.includes(folder));
  if (missingFolders.length) {
    for (const folder of missingFolders) folderPath.enum(folder);
    folderPath.options.enum = [...(folderPath.options.enum ?? []), ...missingFolders];
  }
}
export const UploadedFile = existingUploadedFile || model("UploadedFile", UploadedFileSchema);
export const AuditLog = models.AuditLog || model("AuditLog", AuditLogSchema);
export const ProviderLog = models.ProviderLog || model("ProviderLog", ProviderLogSchema);
export const SyncStatus = models.SyncStatus || model("SyncStatus", SyncStatusSchema);
export const CatalogRefreshScheduleRun =
  models.CatalogRefreshScheduleRun || model("CatalogRefreshScheduleRun", CatalogRefreshScheduleRunSchema);
export const CatalogChangeEvent =
  models.CatalogChangeEvent || model("CatalogChangeEvent", CatalogChangeEventSchema);
export const Notification =
  models.Notification || model("Notification", NotificationSchema);
export const RateLimit = models.RateLimit || model("RateLimit", RateLimitSchema);
export const ApiKey = models.ApiKey || model("ApiKey", ApiKeySchema);
export const ApiRequestLog = models.ApiRequestLog || model("ApiRequestLog", ApiRequestLogSchema);
export const ApiServiceMapping = models.ApiServiceMapping || model("ApiServiceMapping", ApiServiceMappingSchema);
export const ApiIdempotency = models.ApiIdempotency || model("ApiIdempotency", ApiIdempotencySchema);
export const AIAssistantAction = models.AIAssistantAction || model("AIAssistantAction", AIAssistantActionSchema);
export const AIAssistantConversation =
  models.AIAssistantConversation || model("AIAssistantConversation", AIAssistantConversationSchema);
export const AIAssistantChat = models.AIAssistantChat || model("AIAssistantChat", AIAssistantChatSchema);

export type PlatformSettings = {
  api: {
    enabled: boolean;
    standardEnabled: boolean;
    restEnabled: boolean;
    maxKeysPerUser: number;
    requestsPerMinute: number;
    discountEnabled: boolean;
    discountPercent: number;
    allowUserDiscountOverrides: boolean;
    manualSyncEnabled: boolean;
    autoSyncEnabled: boolean;
    minimumSyncIntervalMinutes: number;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    enforceIpAllowlist: boolean;
    providerTimeoutMs: number;
    requireVersionHeader: boolean;
  };
  appearance: {
    designPreset: "default" | "studio" | "orbit" | "atelier" | "pulse" | "midnight" | "meridian" | "sage" | "ledger";
    animationsEnabled: boolean;
    entranceEnabled: boolean;
    floatingEnabled: boolean;
    hoverEnabled: boolean;
    animationColor: string;
    animationSpeed: number;
    loadingAnimationsEnabled: boolean;
    loadingAnimationMode: "random" | "specific";
    selectedLoadingAnimation: (typeof LOADING_ANIMATION_IDS)[number];
    enabledLoadingAnimations: Array<(typeof LOADING_ANIMATION_IDS)[number]>;
  };
  pricing: {
    globalMarginPercent: number;
    categoryMargins: Record<string, number>;
    serviceMargins: Record<string, number>;
  };
  deposits: {
    verificationMode: "manual" | "automatic";
    verificationStartTime: string;
    verificationEndTime: string;
    minimumWalletAddAmount: number;
    payment: {
      qrImageUrl: string;
      upiId: string;
      accountNumber: string;
      ifsc: string;
      accountName: string;
      bankName: string;
      instructions: string;
    };
  };
  provider: { lowBalanceThreshold: number };
  auth: { googleEnabled: boolean };
  email: EmailManagementSettings;
  support: {
    welcomeMessage: string;
    closeMessage: string;
  };
  developerCredit: {
    enabled: boolean;
    label: string;
    name: string;
    url: string;
  };
  siteFooter: {
    enabled: boolean;
    brandName: string;
    brandLogoUrl: string;
    tagline: string;
    description: string;
    quickLinksTitle: string;
    quickLinks: Array<{ label: string; href: string }>;
    supportLinksTitle: string;
    supportLinks: Array<{ label: string; href: string }>;
    contactTitle: string;
    contactEmail: string;
    contactPhone: string;
    whatsappUrl: string;
    address: string;
    businessHours: string;
    copyrightText: string;
  };
  referrals: {
    enabled: boolean;
    commissionPercent: number;
    commissionAmount: number;
    minimumReferredWalletAddAmount: number;
  };
  ai: {
    enabled: boolean;
    actionMode: "preview_confirm" | "admin_direct" | "direct_all";
  };
  catalogSync: {
    dailyRefreshEnabled: boolean;
    dailyRefreshTime: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    socialImageUrl: string;
    googleVerification: string;
    indexPublicPages: boolean;
  };
};

export type EmailManagementSettings = {
  brandName: string;
  primaryColor: string;
  accentColor: string;
  templates: {
    registrationOtp: { subject: string; body: string };
    forgotPasswordOtp: { subject: string; body: string };
    verificationOtp: { subject: string; body: string };
    welcome: { subject: string; headline: string; body: string };
  };
};

export const DEFAULT_EMAIL_MANAGEMENT_SETTINGS: EmailManagementSettings = {
  brandName: "SMM Panel",
  primaryColor: "#0b3038",
  accentColor: "#087e78",
  templates: {
    registrationOtp: {
      subject: "Verify your {{brandName}} email",
      body: "Enter this OTP to finish creating your account.\nMobile number entered for registration: {{phone}}\nThis OTP expires in {{expiryMinutes}} minutes. If you did not create an account, ignore this email.",
    },
    forgotPasswordOtp: {
      subject: "{{brandName}} password reset OTP",
      body: "Your password reset OTP is below. It expires in {{expiryMinutes}} minutes. If you did not request this, ignore this email.",
    },
    verificationOtp: {
      subject: "{{brandName}} verification code",
      body: "Your account verification OTP is below. It expires in {{expiryMinutes}} minutes. If you did not request this, ignore this email.",
    },
    welcome: {
      subject: "Welcome to {{brandName}} — your growth workspace is ready",
      headline: "Welcome aboard, {{name}}!",
      body: "Your account is ready. Explore social growth services, manage your wallet, track orders, and get support from one workspace.",
    },
  },
};

export const DEFAULT_SUPPORT_SETTINGS: PlatformSettings["support"] = {
  welcomeMessage: "Hello {{name}}, thank you for contacting {{brandName}} support. We have received your request and will help you shortly.",
  closeMessage: "Your {{brandName}} support conversation has been closed. If you need more help, please create a new support request.",
};

export const DEFAULT_DEVELOPER_CREDIT: PlatformSettings["developerCredit"] = {
  enabled: false,
  label: "Developed by",
  name: "",
  url: "",
};

export const DEFAULT_SITE_FOOTER: PlatformSettings["siteFooter"] = {
  enabled: true,
  brandName: "SMM Panel",
  brandLogoUrl: "",
  tagline: "Your social growth workspace",
  description: "Manage services, orders, wallet, and support from one simple place.",
  quickLinksTitle: "Quick links",
  quickLinks: [
    { label: "Home", href: "/" },
    { label: "Sign in", href: "/login" },
    { label: "Create account", href: "/register" },
  ],
  supportLinksTitle: "Customer support",
  supportLinks: [
    { label: "Help & support", href: "/dashboard/tickets" },
    { label: "My orders", href: "/dashboard/orders" },
    { label: "My account", href: "/dashboard/profile" },
  ],
  contactTitle: "Contact",
  contactEmail: "",
  contactPhone: "",
  whatsappUrl: "",
  address: "",
  businessHours: "",
  copyrightText: "All rights reserved.",
};

export async function getSettings() {
  const records = await Setting.find().lean();
  const settings: PlatformSettings = {
    api: {
      enabled: false,
      standardEnabled: true,
      restEnabled: true,
      maxKeysPerUser: 3,
      requestsPerMinute: 60,
      discountEnabled: false,
      discountPercent: 0,
      allowUserDiscountOverrides: false,
      manualSyncEnabled: true,
      autoSyncEnabled: false,
      minimumSyncIntervalMinutes: 60,
      maintenanceMode: false,
      maintenanceMessage: "The reseller API is temporarily under maintenance. Please try again later.",
      enforceIpAllowlist: false,
      providerTimeoutMs: 15000,
      requireVersionHeader: false,
    },
    appearance: {
      designPreset: "default",
      animationsEnabled: true,
      entranceEnabled: true,
      floatingEnabled: true,
      hoverEnabled: true,
      animationColor: "#14b8a6",
      animationSpeed: 1,
      loadingAnimationsEnabled: true,
      loadingAnimationMode: "random",
      selectedLoadingAnimation: LOADING_ANIMATION_IDS[0],
      enabledLoadingAnimations: DEFAULT_ENABLED_LOADING_ANIMATIONS,
    },
    pricing: { globalMarginPercent: 20, categoryMargins: {}, serviceMargins: {} },
    deposits: {
      verificationMode: "manual",
      ...DEFAULT_VERIFICATION_SCHEDULE,
      minimumWalletAddAmount: 0,
      payment: {
        qrImageUrl: "",
        upiId: "",
        accountNumber: "",
        ifsc: "",
        accountName: "",
        bankName: "",
        instructions: "",
      },
    },
    provider: { lowBalanceThreshold: 100 },
    auth: { googleEnabled: false },
    email: DEFAULT_EMAIL_MANAGEMENT_SETTINGS,
    support: DEFAULT_SUPPORT_SETTINGS,
    developerCredit: DEFAULT_DEVELOPER_CREDIT,
    siteFooter: DEFAULT_SITE_FOOTER,
    referrals: {
      enabled: true,
      commissionPercent: 2,
      commissionAmount: 0,
      minimumReferredWalletAddAmount: 0,
    },
    ai: { enabled: false, actionMode: "preview_confirm" },
    catalogSync: { dailyRefreshEnabled: true, dailyRefreshTime: "00:00" },
    seo: {
      defaultTitle: "SMM Panel | Social Growth, Simplified",
      defaultDescription: "Manage social media services, orders, wallet, and support from one professional reseller workspace.",
      socialImageUrl: "",
      googleVerification: "",
      indexPublicPages: true,
    },
  };

  for (const record of records as Array<{ key: string; value: unknown }>) {
    if (record.key === "api" && record.value && typeof record.value === "object" && !Array.isArray(record.value)) {
      settings.api = { ...settings.api, ...(record.value as Partial<PlatformSettings["api"]>) };
    }
    if (record.key === "appearance" && record.value && typeof record.value === "object" && !Array.isArray(record.value)) {
      const value = record.value as Partial<PlatformSettings["appearance"]>;
      settings.appearance = {
        ...settings.appearance,
        ...value,
      };
    }
    if (record.key === "pricing") settings.pricing = { ...settings.pricing, ...(record.value as Partial<PlatformSettings["pricing"]>) };
    if (record.key === "deposits") {
      const value = record.value as Partial<PlatformSettings["deposits"]>;
      settings.deposits = {
        ...settings.deposits,
        ...value,
        payment: {
          ...settings.deposits.payment,
          ...(value.payment ?? {}),
        },
      };
    }
    if (record.key === "provider") settings.provider = { ...settings.provider, ...(record.value as Partial<PlatformSettings["provider"]>) };
    if (record.key === "auth") settings.auth = { ...settings.auth, ...(record.value as Partial<PlatformSettings["auth"]>) };
    if (record.key === "email") {
      const value = record.value as Partial<EmailManagementSettings>;
      settings.email = {
        ...settings.email,
        ...value,
        templates: {
          ...settings.email.templates,
          ...(value.templates ?? {}),
        },
      };
    }
    if (record.key === "support") {
      settings.support = {
        ...settings.support,
        ...(record.value as Partial<PlatformSettings["support"]>),
      };
    }
    if (record.key === "developerCredit") {
      settings.developerCredit = {
        ...settings.developerCredit,
        ...(record.value as Partial<PlatformSettings["developerCredit"]>),
      };
    }
    if (record.key === "siteFooter") {
      const value = record.value as Partial<PlatformSettings["siteFooter"]>;
      settings.siteFooter = {
        ...settings.siteFooter,
        ...value,
        quickLinks: value.quickLinks ?? settings.siteFooter.quickLinks,
        supportLinks: value.supportLinks ?? settings.siteFooter.supportLinks,
      };
    }
    if (record.key === "referrals") settings.referrals = { ...settings.referrals, ...(record.value as Partial<PlatformSettings["referrals"]>) };
    if (record.key === "ai") settings.ai = { ...settings.ai, ...(record.value as Partial<PlatformSettings["ai"]>) };
    if (record.key === "catalogSync") {
      settings.catalogSync = { ...settings.catalogSync, ...(record.value as Partial<PlatformSettings["catalogSync"]>) };
    }
    if (record.key === "seo") {
      settings.seo = { ...settings.seo, ...(record.value as Partial<PlatformSettings["seo"]>) };
    }
  }

  settings.email.brandName = settings.siteFooter.brandName;
  return settings;
}

export type MongoDoc = mongoose.Document & { _id: mongoose.Types.ObjectId };
