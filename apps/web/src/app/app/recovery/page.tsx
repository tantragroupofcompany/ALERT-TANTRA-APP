'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function RecoveryScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Account Recovery</h1>
          <p className="mt-1 text-xs text-slate-400">
            Recovery uses non-enumerating verification so account existence is never disclosed to
            unauthorized callers.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="rec-mobile" className="block text-xs font-medium text-slate-300 mb-1">
                Registered Mobile Number
              </label>
              <input
                id="rec-mobile"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="+919876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rec-email" className="block text-xs font-medium text-slate-300 mb-1">
                Recovery Email (Optional)
              </label>
              <input
                id="rec-email"
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Initiate Recovery Request
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="If a matching account exists, recovery verification will be initiated once messaging providers are enabled in Part 2." />
            </div>
          )}
          <div className="mt-5 text-center text-xs text-slate-400">
            <Link href="/app/login" className="hover:text-emerald-300">
              ← Back to Login
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
