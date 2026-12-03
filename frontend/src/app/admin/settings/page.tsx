"use client";

import { useEffect, useState } from "react";
import { SettingsForm, ActionButton } from "@/components/admin-controls";
import { AdminHeader } from "@/components/admin-ui";
import { AppShell } from "@/components/app-shell";
import { AnimationControls } from "@/components/animation-controls";
import { AIAssistantSettings } from "@/components/ai-assistant-settings";
import { ApiManagementSettings } from "@/components/api-management-settings";
import { DEFAULT_SEO_SETTINGS, SeoSettings, type SeoSettingsValue } from "@/components/seo-settings";
import { DeveloperCreditSettings } from "@/components/developer-credit-settings";
import { SiteFooterSettings } from "@/components/site-footer-settings";
import {
  DEFAULT_DEVELOPER_CREDIT,
  DEFAULT_SITE_FOOTER,
  type DeveloperCreditSettings as DeveloperCreditSettingsValue,
  type SiteFooterSettings as SiteFooterSettingsValue,
} from "@/components/developer-credit-footer";
import { apiJson } from "@/lib/client-api";
import {
  DEFAULT_MOTION_SETTINGS,
  type MotionSettings,
} from "@/components/motion-settings-provider";

type PlatformSettings = {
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
  appearance: MotionSettings;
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
  developerCredit: DeveloperCreditSettingsValue;
  siteFooter: SiteFooterSettingsValue;
  referrals: {
    enabled: boolean;
    commissionPercent: number;
    commissionAmount: number;
    minimumReferredWalletAddAmount: number;
  };
  ai: {
    enabled: boolean;
    actionMode: "preview_confirm" | "admin_direct" | "direct_all";
    keyConfigured: boolean;
  };
  seo: SeoSettingsValue;
};

const DEFAULT_SETTINGS: PlatformSettings = {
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
  appearance: DEFAULT_MOTION_SETTINGS,
  deposits: {
    verificationMode: "manual",
    verificationStartTime: "",
    verificationEndTime: "",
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
  developerCredit: DEFAULT_DEVELOPER_CREDIT,
  siteFooter: DEFAULT_SITE_FOOTER,
  referrals: {
    enabled: true,
    commissionPercent: 2,
    commissionAmount: 0,
    minimumReferredWalletAddAmount: 0,
  },
  ai: { enabled: false, actionMode: "preview_confirm", keyConfigured: false },
  seo: DEFAULT_SEO_SETTINGS,
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;

    apiJson("/api/admin/settings")
      .then((nextSettings) => {
        if (!mounted) return;
        if (!nextSettings?.appearance || !nextSettings?.deposits) {
          throw new Error(nextSettings?.message ?? "Unable to load administrator settings.");
        }
        setSettings({
          ...DEFAULT_SETTINGS,
          ...nextSettings,
          api: { ...DEFAULT_SETTINGS.api, ...(nextSettings.api ?? {}) },
          developerCredit: nextSettings.developerCredit ?? DEFAULT_DEVELOPER_CREDIT,
          siteFooter: {
            ...DEFAULT_SITE_FOOTER,
            ...(nextSettings.siteFooter ?? {}),
            quickLinks: nextSettings.siteFooter?.quickLinks ?? DEFAULT_SITE_FOOTER.quickLinks,
            supportLinks: nextSettings.siteFooter?.supportLinks ?? DEFAULT_SITE_FOOTER.supportLinks,
          },
          ai: { ...DEFAULT_SETTINGS.ai, ...(nextSettings.ai ?? {}) },
          seo: { ...DEFAULT_SEO_SETTINGS, ...(nextSettings.seo ?? {}) },
        });
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (mounted) {
          setSettings(DEFAULT_SETTINGS);
          setLoadError(error instanceof Error ? error.message : "Unable to load administrator settings.");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AppShell>
      <AdminHeader
        eyebrow="Platform controls"
        title="Platform settings"
        description="Website design and animations, deposit verification, payment details, referral commission, and provider balance alerts."
      />
      <div id="animation-settings" className="mb-6 scroll-mt-24">
        {loadError && (
          <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            {loadError}
          </p>
        )}
        <AnimationControls
          key={JSON.stringify(settings.appearance)}
          initialSettings={settings.appearance}
        />
      </div>
      <SeoSettings
        key={JSON.stringify(settings.seo)}
        initialSettings={settings.seo}
      />
      <div className="mb-4 px-4 lg:px-0">
        <ActionButton label="Backfill referral codes" endpoint="/api/admin/backfill-referrals" method="POST" confirmMessage="Assign referral codes to users missing them?" />
      </div>
      <SiteFooterSettings
        key={JSON.stringify(settings.siteFooter)}
        initialSettings={settings.siteFooter}
      />
      <DeveloperCreditSettings initialSettings={settings.developerCredit ?? DEFAULT_DEVELOPER_CREDIT} />
      <ApiManagementSettings
        key={JSON.stringify(settings.api)}
        initialSettings={settings.api}
      />
      <AIAssistantSettings
        key={JSON.stringify(settings.ai)}
        initialEnabled={settings.ai.enabled}
        initialActionMode={settings.ai.actionMode}
        keyConfigured={settings.ai.keyConfigured}
      />
      <SettingsForm
        key={JSON.stringify([settings.deposits, settings.provider, settings.referrals])}
        mode={settings.deposits.verificationMode}
        startTime={settings.deposits.verificationStartTime}
        endTime={settings.deposits.verificationEndTime}
        payment={settings.deposits.payment}
        minimumWalletAddAmount={settings.deposits.minimumWalletAddAmount}
        lowBalanceThreshold={settings.provider.lowBalanceThreshold}
        referralEnabled={settings.referrals.enabled}
        referralCommissionPercent={settings.referrals.commissionPercent}
        referralCommissionAmount={settings.referrals.commissionAmount}
        referralMinimumWalletAddAmount={settings.referrals.minimumReferredWalletAddAmount}
      />
    </AppShell>
  );
}
