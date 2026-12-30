'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function MobileNumberScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Enter Your Mobile Number</h1>
          <p className="mt-1 text-xs text-slate-400">
            Used strictly for account identity verification via one-time passcode. Mobile number
            alone never grants access to bank transactions.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="mobile-input" className="block text-xs font-medium text-slate-300 mb-1">
                Mobile Number (India +91)
              </label>
              <input
                id="mobile-input"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white tracking-wider focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Request Verification OTP
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4 space-y-2">
              <PartOneNoticeBanner text="OTP delivery provider is not configured in Part 1. No SMS was sent." />
              <Link
                href="/app/verify-otp"
                className="block text-center text-xs font-semibold text-emerald-400 hover:underline"
              >
                Open OTP Verification Screen →
              </Link>
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
