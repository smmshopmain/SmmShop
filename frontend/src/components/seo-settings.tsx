"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { apiJson } from "@/lib/client-api";

export type SeoSettingsValue = {
  defaultTitle: string;
  defaultDescription: string;
  socialImageUrl: string;
  googleVerification: string;
  indexPublicPages: boolean;
};

export const DEFAULT_SEO_SETTINGS: SeoSettingsValue = {
  defaultTitle: "SMM Panel | Social Growth, Simplified",
  defaultDescription: "Manage social media services, orders, wallet, and support from one professional reseller workspace.",
  socialImageUrl: "",
  googleVerification: "",
  indexPublicPages: true,
};

export function SeoSettings({ initialSettings }: { initialSettings: SeoSettingsValue }) {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [showGoogleVerification, setShowGoogleVerification] = useState(false);

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const result = await apiJson("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({ key: "seo", value: settings }),
      });
      if (!result?.ok) throw new Error(result?.message ?? "Unable to save SEO settings.");
      setMessage("SEO settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save SEO settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-6 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-neutral-950">SEO management</h2>
      <p className="mt-1 text-sm text-neutral-600">Configure public-page defaults and Google Search Console verification metadata.</p>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">Default title</span>
          <input
            value={settings.defaultTitle}
            maxLength={70}
            onChange={(event) => setSettings({ ...settings, defaultTitle: event.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">Social image URL</span>
          <input
            value={settings.socialImageUrl}
            maxLength={2048}
            onChange={(event) => setSettings({ ...settings, socialImageUrl: event.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm"
          />
        </label>
        <label className="block lg:col-span-2">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">Default description</span>
          <textarea
            value={settings.defaultDescription}
            maxLength={160}
            rows={3}
            onChange={(event) => setSettings({ ...settings, defaultDescription: event.target.value })}
            className="w-full rounded-xl border border-neutral-300 px-3 py-2.5 text-sm"
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-neutral-600">Google verification content</span>
          <div className="flex overflow-hidden rounded-xl border border-neutral-300 focus-within:ring-2 focus-within:ring-teal-700">
            <input
              type={showGoogleVerification ? "text" : "password"}
              value={settings.googleVerification}
              maxLength={200}
              autoComplete="off"
              onChange={(event) => setSettings({ ...settings, googleVerification: event.target.value })}
              className="min-w-0 flex-1 px-3 py-2.5 text-sm outline-none"
              placeholder="Paste only the content value"
            />
            <button
              type="button"
              onClick={() => setShowGoogleVerification((visible) => !visible)}
              aria-label={showGoogleVerification ? "Hide Google verification content" : "Show Google verification content"}
              aria-pressed={showGoogleVerification}
              className="grid w-11 shrink-0 place-items-center text-neutral-600 hover:bg-neutral-100"
            >
              {showGoogleVerification ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
          <span className="mt-2 block text-xs text-neutral-500">
            For example, copy the value of content=&quot;...&quot; from the Search Console HTML meta tag.
          </span>
        </label>
        <label className="flex items-center gap-3 self-end pb-3 text-sm font-semibold text-neutral-700">
          <input
            type="checkbox"
            checked={settings.indexPublicPages}
            onChange={(event) => setSettings({ ...settings, indexPublicPages: event.target.checked })}
            className="size-4"
          />
          Allow public pages to be indexed
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={save} disabled={saving} className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Save SEO settings"}
        </button>
        {message && <p role="status" className="text-sm text-neutral-600">{message}</p>}
      </div>
    </section>
  );
}
