'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function RegisterScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <h1 className="text-xl font-bold text-white">Create Customer Account</h1>
          <p className="mt-1 text-xs text-slate-400">
            Minimum personal information required. We never ask for bank passwords or UPI PINs.
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300 mb-1">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-mobile" className="block text-xs font-medium text-slate-300 mb-1">
                Indian Mobile Number
              </label>
              <input
                id="reg-mobile"
                type="tel"
                required
                pattern="^(\+91)?[6-9]\d{9}$"
                placeholder="+919876543210"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300 mb-1">
                Email (Optional)
              </label>
              <input
                id="reg-email"
                type="email"
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-300">
              <input type="checkbox" required className="mt-0.5 accent-emerald-500" />
              <span>I accept the Terms of Service and Privacy Policy.</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-300">
              <input type="checkbox" required className="mt-0.5 accent-emerald-500" />
              <span>
                I understand mobile number alone cannot access bank transactions; authorized
                bank/partner integration and explicit consent are required.
              </span>
            </label>
            <PrimaryButton type="submit" className="w-full">
              Continue to Mobile Verification
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4 space-y-2">
              <PartOneNoticeBanner text="Registration form validated. Connect PostgreSQL and SMS gateway in Part 2 to activate POST /api/v1/auth/register." />
              <Link
                href="/app/verify-otp"
                className="block text-center text-xs font-semibold text-emerald-400 hover:underline"
              >
                Proceed to OTP Screen UI →
              </Link>
            </div>
          )}
          <div className="mt-5 flex justify-between text-xs text-slate-400">
            <Link href="/app/login" className="hover:text-emerald-300">
              Already registered? Log in
            </Link>
            <Link href="/app/mobile" className="hover:text-emerald-300">
              Mobile screen
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
