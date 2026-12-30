'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function ResetPasswordScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Reset Password</h1>
          <p className="mt-1 text-xs text-slate-400">
            Verify your recovery OTP and choose a strong new password (12+ characters, upper,
            lower, number & symbol). All active sessions are revoked after reset.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="rp-mobile" className="block text-xs font-medium text-slate-300 mb-1">
                Mobile Number
              </label>
              <input
                id="rp-mobile"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="+919876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rp-otp" className="block text-xs font-medium text-slate-300 mb-1">
                Recovery OTP (6 Digits)
              </label>
              <input
                id="rp-otp"
                type="text"
                inputMode="numeric"
                required
                pattern="^\d{6}$"
                maxLength={6}
                placeholder="••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-center font-mono tracking-[0.4em] text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rp-pass" className="block text-xs font-medium text-slate-300 mb-1">
                New Strong Password
              </label>
              <input
                id="rp-pass"
                type="password"
                required
                minLength={12}
                placeholder="Minimum 12 characters"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Reset Password & Revoke Sessions
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="Reset flow validated for POST /api/v1/auth/reset-password. Requires a verified recovery OTP from the live backend." />
            </div>
          )}
          <div className="mt-5 text-center text-xs text-slate-400">
            <Link href="/app/login" className="hover:text-emerald-300">
              ← Return to Login
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
