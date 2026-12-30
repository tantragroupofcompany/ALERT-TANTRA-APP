'use client';

import { useState } from 'react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function ProfileScreen() {
  const [saved, setSaved] = useState(false);

  return (
    <CustomerShell
      title="Profile"
      subtitle="Data-minimized customer profile settings and regional preferences."
    >
      <SurfaceCard className="max-w-xl">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(true);
          }}
        >
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              placeholder="Sign in to load your profile"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-lang" className="block text-xs font-medium text-slate-300 mb-1">
              Preferred Alert Language
            </label>
            <select
              id="prof-lang"
              defaultValue="en-IN"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi</option>
              <option value="mr-IN">Marathi</option>
            </select>
          </div>
          <PrimaryButton type="submit">Save Preferences (UI Preview)</PrimaryButton>
          {saved && (
            <PartOneNoticeBanner text="Profile form validated. Connect authenticated session in Part 2 to persist via PATCH /api/v1/users/me/profile." />
          )}
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
