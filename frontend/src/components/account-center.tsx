"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { ChangePasswordForm, ProfileSettingsForm } from "@/components/change-password-form";
import { ContentLoading } from "@/components/content-loading";
import { apiJson } from "@/lib/client-api";
import { roleLabel, UserRole } from "@/lib/roles";
import { LoginHistoryEntry, LoginHistoryList } from "@/components/login-history-list";
import { localeNames, locales, type Locale } from "@/lib/i18n";
import { useLanguage } from "@/components/language-provider";

type AccountProfile = {
  name: string;
  email: string;
  phone: string;
  referralCode: string;
  referralEarnings: number;
  walletBalance: number;
  createdAt: string;
  lastLoginAt: string;
  loginHistory: LoginHistoryEntry[];
  role: UserRole;
  preferredLanguage: Locale;
  automaticLanguageDetection: boolean;
};

export function AccountCenter() {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setLoadError("");
      try {
        const user = await apiJson("/api/auth/me", { cache: "no-store" });
        if (!user?.ok) {
          throw new Error(user?.message ?? "Unable to load account details.");
        }
        if (!active) return;
        setProfile({
          name: user.name ?? "",
          email: user.email ?? "",
          phone: user.phone ?? "",
          referralCode: user.referralCode ?? "",
          referralEarnings: Number(user.referralEarnings ?? 0),
          walletBalance: Number(user.walletBalance ?? 0),
          createdAt: user.createdAt ?? "",
          lastLoginAt: user.lastLoginAt ?? "",
          loginHistory: Array.isArray(user.loginHistory) ? user.loginHistory : [],
          role: user.role ?? "user",
          preferredLanguage: user.preferredLanguage ?? "en",
          automaticLanguageDetection: user.automaticLanguageDetection ?? true,
        });
      } catch {
        if (active) setLoadError("Unable to load account details. Check your connection and try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [retry]);

  if (loading) {
    return (
      <div className="grid min-h-72 place-items-center">
        <ContentLoading label="Loading your account details..." />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        <p className="font-semibold">{loadError || "Unable to load account details."}</p>
        <button
          type="button"
          onClick={() => setRetry((attempt) => attempt + 1)}
          className="mt-3 rounded-lg bg-rose-800 px-4 py-2 text-xs font-bold text-white hover:bg-rose-900"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <section className="profile-command mb-6 grid gap-5 overflow-hidden rounded-[1.7rem] border border-neutral-200 bg-white p-5 shadow-sm sm:p-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-800">
            <UserRound className="size-3.5" /> Account center
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-neutral-950">{profile.name || "Your account"}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">{profile.email || "Account email not available"}</p>
        </div>
        <div className="profile-role-card flex items-center gap-3 rounded-2xl bg-slate-950 p-4 text-white">
          <span className="grid size-11 place-items-center rounded-xl bg-white/10 text-teal-100">
            {profile.role !== "user" ? <ShieldCheck className="size-5" /> : <UserRound className="size-5" />}
          </span>
          <span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.15em] text-slate-300">Account access</span>
            <span className="mt-1 block truncate text-sm font-bold">{roleLabel(profile.role)}</span>
          </span>
        </div>
      </section>
      <div className="profile-overview mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ProfileSummary label="Wallet balance" value={`Rs.${profile.walletBalance.toFixed(2)}`} />
        <ProfileSummary label="Referral earnings" value={`Rs.${profile.referralEarnings.toFixed(2)}`} />
        <ProfileSummary label="Member since" value={formatProfileDate(profile.createdAt)} />
        <ProfileSummary label="Last login" value={formatProfileDate(profile.lastLoginAt)} />
      </div>
      <div className="profile-workspace grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <ProfileSettingsForm profile={profile} />
        <ChangePasswordForm />
      </div>
      <LanguagePreferences profile={profile} onUpdate={setProfile} />
      <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-neutral-950">Recent login history</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Up to 10 recent sign-ins. Location is approximate and depends on information provided by the network.
        </p>
        <LoginHistoryList entries={profile.loginHistory} />
      </section>
    </>
  );
}

function LanguagePreferences({
  profile,
  onUpdate,
}: {
  profile: AccountProfile;
  onUpdate: Dispatch<SetStateAction<AccountProfile | null>>;
}) {
  const { applyLanguagePreference } = useLanguage();
  const [preferredLanguage, setPreferredLanguage] = useState<Locale>(profile.preferredLanguage);
  const [automaticLanguageDetection, setAutomaticLanguageDetection] = useState(profile.automaticLanguageDetection);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function savePreferences() {
    setSaving(true);
    setMessage("");
    try {
      const result = await apiJson("/api/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ preferredLanguage, automaticLanguageDetection }),
      });
      if (!result?.ok) throw new Error(result?.message ?? "Unable to save language preference.");
      applyLanguagePreference(preferredLanguage, automaticLanguageDetection);
      onUpdate((current) => current ? {
        ...current,
        preferredLanguage,
        automaticLanguageDetection,
      } : current);
      setMessage("Language preference saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save language preference.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-neutral-950">Language preferences</h2>
      <p className="mt-1 text-sm text-neutral-600">Choose the language and detection behavior for this account.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,280px)_1fr] sm:items-end">
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">Preferred language</span>
          <select
            value={preferredLanguage}
            onChange={(event) => setPreferredLanguage(event.target.value as Locale)}
            className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-sm"
          >
            {locales.map((locale) => (
              <option key={locale} value={locale}>{localeNames[locale]}</option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-neutral-700">
          <input
            type="checkbox"
            checked={automaticLanguageDetection}
            onChange={(event) => setAutomaticLanguageDetection(event.target.checked)}
            className="size-4"
          />
          Automatically detect language
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={savePreferences}
          disabled={saving}
          className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save language preference"}
        </button>
        {message && <p className="text-sm text-neutral-600" role="status">{message}</p>}
      </div>
    </section>
  );
}

function formatProfileDate(value: string) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function ProfileSummary({ label, value }: { label: string; value: string }) {
  return (
    <section className="profile-summary rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">{label}</p>
      <p className="mt-2 break-words text-lg font-extrabold tracking-tight text-neutral-950">{value}</p>
    </section>
  );
}
