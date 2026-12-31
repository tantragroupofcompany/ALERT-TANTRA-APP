'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, CreditCard, ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import { SUBSCRIPTION_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function SubscriptionScreen() {
  const [agreed, setAgreed] = useState(false);

  return (
    <CustomerShell
      title="Subscription & Payments"
      subtitle="ALERT TANTRA Monthly — ₹2 / month (INR). Explicit customer consent required; gateway credentials not live."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <SurfaceCard className="lg:col-span-7 border-emerald-500/35 bg-gradient-to-br from-[#0f172a] to-[#0b1f29]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-white">ALERT TANTRA Monthly</h2>
              <p className="text-xs text-slate-300 mt-1">Independent Multi-Bank Transaction Alerts</p>
            </div>
            <StatusBadge label="₹2 / MONTH • INR" tone="emerald" />
          </div>
          <p className="mt-5 text-4xl font-bold text-white">
            ₹2<span className="text-base font-normal text-slate-400"> / month</span>
          </p>
          <ul className="mt-5 space-y-2 text-xs text-slate-200">
            {[
              'Up to 5 authorized linked bank accounts',
              'Small-value debit & credit alerts (₹0.10, ₹0.50, ₹1+ when supplied by authorized partners)',
              'Push notifications (Android FCM & iOS APNs once configured)',
              'Localized English, Hindi & Gujarati alert templates',
              'Cancel anytime — account & historical data are never deleted on expiry',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100/90 space-y-1">
            <p>{SUBSCRIPTION_DISCLOSURES.rbiMandateNotice}</p>
            <a
              href="https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=13374"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:underline"
            >
              View RBI e-mandate notification <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>

          <label className="mt-5 flex items-start gap-2.5 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 accent-emerald-500"
            />
            <span>
              I explicitly agree to the ALERT TANTRA Monthly plan (₹2/month, INR) terms. I understand
              live charging requires an authorized payment provider.
            </span>
          </label>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/app/subscription/checkout"
              aria-disabled={!agreed}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                agreed
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-slate-800 text-slate-500 pointer-events-none'
              }`}
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              Continue to Checkout
            </Link>
            <Link
              href="/app/subscription/history"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-slate-500 transition"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              History & Invoices
            </Link>
          </div>
        </SurfaceCard>

        <div className="lg:col-span-5 space-y-4">
          <SurfaceCard>
            <h3 className="text-sm font-semibold text-white mb-3">Current Subscription Status</h3>
            <dl className="space-y-2 text-xs">
              {[
                ['Current Plan', 'ALERT TANTRA Monthly (Not Started)'],
                ['Subscription Status', 'CREATED / NO ACTIVE PLAN'],
                ['Payment Status', 'NO LIVE GATEWAY CONFIGURED'],
                ['Next Billing Date', '—'],
                ['Expiry Date', '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-slate-800/80 pb-2">
                  <dt className="text-slate-400">{k}</dt>
                  <dd className="font-medium text-slate-200">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <PrimaryButton disabled className="text-xs py-2">
                Renew Plan
              </PrimaryButton>
              <button
                type="button"
                disabled
                className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
              >
                Cancel Subscription
              </button>
            </div>
          </SurfaceCard>

          <SurfaceCard>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Payment Provider Readiness
            </div>
            <div className="space-y-2 text-xs text-slate-300">
              {['Razorpay', 'Cashfree', 'PhonePe Payment Gateway'].map((gw) => (
                <div key={gw} className="flex items-center justify-between">
                  <span>{gw}</span>
                  <StatusBadge label="NOT CONFIGURED" tone="amber" />
                </div>
              ))}
            </div>
            <div className="mt-4">
              <PartOneNoticeBanner text="Zero card numbers, UPI PINs, ATM PINs, OTPs, or bank passwords are ever collected or stored." />
            </div>
          </SurfaceCard>
        </div>
      </div>
    </CustomerShell>
  );
}
