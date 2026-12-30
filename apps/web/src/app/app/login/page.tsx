'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function LoginScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Customer Log In</h1>
          <p className="mt-1 text-xs text-slate-400">
            Sign in with your registered mobile number and OTP verification.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="login-mobile" className="block text-xs font-medium text-slate-300 mb-1">
                Registered Mobile Number
              </label>
              <input
                id="login-mobile"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="+919876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Send Login OTP
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="API endpoint POST /api/v1/auth/login is ready. Connect PostgreSQL and an approved OTP provider in Part 2." />
            </div>
          )}
          <div className="mt-5 flex justify-between text-xs text-slate-400">
            <Link href="/app/recovery" className="hover:text-emerald-300">
              Forgot account?
            </Link>
            <Link href="/app/register" className="hover:text-emerald-300">
              Create account
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
