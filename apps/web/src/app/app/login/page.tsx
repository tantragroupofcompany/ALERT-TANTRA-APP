'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function LoginScreen() {
  const [mode, setMode] = useState<'otp' | 'password'>('otp');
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
            Sign in with OTP or your password. Errors never disclose whether a mobile number is
            registered.
          </p>

          <div className="mt-4 grid grid-cols-2 rounded-xl bg-slate-950 p-1 border border-slate-800">
            {(['otp', 'password'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setSubmitted(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === tab
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab === 'otp' ? 'OTP Login' : 'Password Login'}
              </button>
            ))}
          </div>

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
            {mode === 'password' && (
              <div>
                <label htmlFor="login-pass" className="block text-xs font-medium text-slate-300 mb-1">
                  Password
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            )}
            <PrimaryButton type="submit" className="w-full">
              {mode === 'otp' ? 'Send Login OTP' : 'Sign In Securely'}
            </PrimaryButton>
          </form>
          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="Login validated for POST /api/v1/auth/login (device-aware session & refresh token rotation ready)." />
            </div>
          )}
          <div className="mt-5 flex justify-between text-xs text-slate-400">
            <Link href="/app/forgot-password" className="hover:text-emerald-300">
              Forgot password?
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
