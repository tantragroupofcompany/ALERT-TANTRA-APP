'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SUBSCRIPTION_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function SubscriptionCheckoutPage() {
  const [provider, setProvider] = useState('RAZORPAY');
  const [submitted, setSubmitted] = useState(false);

  return (
    <CustomerShell
      title="Subscription Checkout — ₹2/month"
      subtitle="Server-side verified payment checkout. Frontend never marks a subscription ACTIVE on its own."
    >
      <SurfaceCard className="max-w-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">ALERT TANTRA Monthly (INR)</h2>
          <StatusBadge label="₹2.00 / MONTH" tone="emerald" />
        </div>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <div>
            <label htmlFor="gw-select" className="block text-xs font-medium text-slate-300 mb-1">
              Payment Gateway Adapter
            </label>
            <select
              id="gw-select"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="RAZORPAY">Razorpay (Not Configured)</option>
              <option value="CASHFREE">Cashfree (Not Configured)</option>
              <option value="PHONEPE_PG">PhonePe Payment Gateway (Not Configured)</option>
            </select>
          </div>
          <label className="flex items-start gap-2.5 text-xs text-slate-300">
            <input type="checkbox" className="mt-0.5 accent-emerald-500" />
            <span>
              Prefer recurring e-mandate (subject to RBI e-mandate framework & provider support for
              ₹2 recurring mandates; manual renewal fallback available).
            </span>
          </label>
          <p className="text-[11px] text-slate-400">{SUBSCRIPTION_DISCLOSURES.noFrontendTrust}</p>
          <PrimaryButton type="submit" className="w-full">
            Check Checkout Readiness (No Charge)
          </PrimaryButton>
          {submitted && (
            <PartOneNoticeBanner text="Payment gateway credentials are NOT configured locally. No charge or fake payment success was produced. Configure authorized merchant keys to enable live POST /api/v1/subscriptions/checkout." />
          )}
          <div className="pt-2 text-center text-xs">
            <Link href="/app/subscription" className="text-slate-400 hover:text-emerald-300">
              ← Back to Subscription Plan
            </Link>
          </div>
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
