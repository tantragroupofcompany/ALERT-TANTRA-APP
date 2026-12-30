'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Lock } from 'lucide-react';
import { CORPORATE_ROLES, CORPORATE_ROLE_DEFINITIONS } from '@alert-tantra/shared';
import { BrandLogo, PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function CorporateLoginPage() {
  const [roleContext, setRoleContext] = useState('FOUNDER');
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard>
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Corporate Executive & Admin Login
            </span>
          </div>
          <h1 className="text-xl font-bold text-white">Sign in to Corporate Portal</h1>
          <p className="mt-1 text-xs text-slate-400">
            Separate identity & MFA-ready authentication for Founder, CEO & MD, Chairman, and
            authorized teams.
          </p>

          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="corp-role" className="block text-xs font-medium text-slate-300 mb-1">
                Role Context
              </label>
              <select
                id="corp-role"
                value={roleContext}
                onChange={(e) => setRoleContext(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {CORPORATE_ROLES.map((code) => (
                  <option key={code} value={code}>
                    {CORPORATE_ROLE_DEFINITIONS[code].displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="corp-email" className="block text-xs font-medium text-slate-300 mb-1">
                Corporate Email
              </label>
              <input
                id="corp-email"
                type="email"
                required
                placeholder="name@alerttantra.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="corp-pass" className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                id="corp-pass"
                type="password"
                required
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="corp-mfa" className="block text-xs font-medium text-slate-300 mb-1">
                MFA Code (6-digit TOTP when enabled)
              </label>
              <input
                id="corp-mfa"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white tracking-widest focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Authenticate (Part 1 UI Foundation)
            </PrimaryButton>
          </form>

          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="UI validation complete. Connect PostgreSQL and provision invited employee credentials in Part 2/Admin Onboarding to activate POST /api/v1/corporate/auth/login. No hardcoded credentials exist." />
            </div>
          )}

          <div className="mt-5 text-center text-xs text-slate-400">
            <Link href="/corporate" className="hover:text-emerald-300">
              ← Back to RBAC Matrix
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
