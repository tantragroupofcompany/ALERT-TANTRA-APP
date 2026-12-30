'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function ForgotPasswordScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Forgot Password / PIN</h1>
          <p className="mt-1 text-xs text-slate-400">
            Enter your registered mobile number. For security, responses never disclose whether an
            account exists.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="fp-mobile" className="block text-xs font-medium text-slate-300 mb-1">
                Registered Mobile Number (+91)
              </label>
              <input
                id="fp-mobile"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="+919876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Request Recovery OTP
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4 space-y-2">
              <PartOneNoticeBanner text="UI flow validated for POST /api/v1/auth/forgot-password. Configure an authorized SMS provider for live OTP delivery." />
              <Link
                href="/app/reset-password"
                className="block text-center text-xs font-semibold text-emerald-400 hover:underline"
              >
                Continue to Reset Password Screen →
              </Link>
            </div>
          )}
          <div className="mt-5 flex justify-between text-xs text-slate-400">
            <Link href="/app/login" className="hover:text-emerald-300">
              ← Back to Login
            </Link>
            <Link href="/app/recovery" className="hover:text-emerald-300">
              Account Recovery
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
