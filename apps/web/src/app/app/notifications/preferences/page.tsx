'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function NotificationPreferencesPage() {
  const [saved, setSaved] = useState(false);

  return (
    <CustomerShell
      title="Notification Preferences"
      subtitle="Control alert categories, delivery channels, privacy preview, sound, vibration, and language (English, Hindi, Gujarati)."
    >
      <SurfaceCard className="max-w-2xl">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 text-xs text-slate-200">
            {[
              ['Debit Notifications', true],
              ['Credit Notifications', true],
              ['Security Notifications', true],
              ['Bank Account Notifications', true],
              ['Consent Notifications', true],
              ['Subscription Notifications', true],
              ['Push Notifications (Primary)', true],
              ['Optional SMS Notifications', false],
              ['Optional Email Notifications', false],
              ['Sound On', true],
              ['Vibration On', true],
              ['Show Sensitive Preview', false],
            ].map(([label, defaultChecked]) => (
              <label key={String(label)} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2.5">
                <span>{String(label)}</span>
                <input type="checkbox" defaultChecked={Boolean(defaultChecked)} className="accent-emerald-500" />
              </label>
            ))}
          </div>
          <div>
            <label htmlFor="pref-lang" className="block text-xs font-medium text-slate-300 mb-1">
              Notification Template Language
            </label>
            <select
              id="pref-lang"
              defaultValue="en"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="gu">Gujarati (ગુજરાતી)</option>
            </select>
          </div>
          <p className="text-[11px] text-amber-200/90">
            Disabling device-level push permissions stops alerts from appearing on that device.
            Unlimited SMS is not assumed under ₹2/month pricing.
          </p>
          <div className="flex items-center gap-3">
            <PrimaryButton type="submit">Save Preferences (UI Preview)</PrimaryButton>
            <Link href="/app/notifications" className="text-xs text-slate-400 hover:text-white">
              ← Back to Notifications
            </Link>
          </div>
          {saved && (
            <PartOneNoticeBanner text="Preferences validated for PATCH /api/v1/notification-preferences." />
          )}
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
