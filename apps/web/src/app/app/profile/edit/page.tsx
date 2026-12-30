'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function EditProfileScreen() {
  const [saved, setSaved] = useState(false);

  return (
    <CustomerShell
      title="Edit Profile"
      subtitle="Update display name, email, preferred language, and country. Aadhaar, PAN, and bank credentials are not requested."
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
            <label htmlFor="ep-name" className="block text-xs font-medium text-slate-300 mb-1">
              Full Name
            </label>
            <input
              id="ep-name"
              type="text"
              required
              minLength={2}
              placeholder="Your full name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="ep-email" className="block text-xs font-medium text-slate-300 mb-1">
              Email Address (Optional)
            </label>
            <input
              id="ep-email"
              type="email"
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ep-lang" className="block text-xs font-medium text-slate-300 mb-1">
                Preferred Language
              </label>
              <select
                id="ep-lang"
                defaultValue="en-IN"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="en-IN">English (India)</option>
                <option value="hi-IN">Hindi</option>
                <option value="mr-IN">Marathi</option>
              </select>
            </div>
            <div>
              <label htmlFor="ep-country" className="block text-xs font-medium text-slate-300 mb-1">
                Country
              </label>
              <select
                id="ep-country"
                defaultValue="+91"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="+91">India (+91)</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <PrimaryButton type="submit">Save Profile Changes</PrimaryButton>
            <Link href="/app/profile" className="text-xs text-slate-400 hover:text-white">
              Cancel
            </Link>
          </div>
          {saved && (
            <PartOneNoticeBanner text="Edit profile validated for PATCH /api/v1/customer/profile. Connect an authenticated session against PostgreSQL to persist changes." />
          )}
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
