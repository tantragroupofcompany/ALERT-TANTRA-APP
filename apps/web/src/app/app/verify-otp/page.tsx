'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function VerifyOtpScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Verify 6-Digit OTP</h1>
          <p className="mt-1 text-xs text-slate-400">
            OTPs are HMAC-hashed, expire after 5 minutes, and lock after repeated invalid attempts.
            Never share your OTP with anyone.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="otp-code" className="block text-xs font-medium text-slate-300 mb-1">
                One-Time Passcode
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                required
                pattern="^\d{6}$"
                maxLength={6}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-center text-2xl font-mono tracking-[0.5em] text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Verify & Continue
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4 space-y-2">
              <PartOneNoticeBanner text="UI verification flow validated. Backend endpoint POST /api/v1/auth/otp/verify enforces expiry, attempt limits, and HMAC timing-safe checks." />
              <Link
                href="/app/dashboard"
                className="block text-center text-xs font-semibold text-emerald-400 hover:underline"
              >
                Preview Customer Dashboard →
              </Link>
            </div>
          )}
          <div className="mt-5 text-center text-xs text-slate-400">
            <Link href="/app/mobile" className="hover:text-emerald-300">
              ← Change Mobile Number
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
