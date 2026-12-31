import Link from 'next/link';
import { PublicSiteLayout } from '@/components/PublicSiteLayout';

export default function PricingPage() {
  return (
    <PublicSiteLayout
      title="Subscription Plans"
      subtitle="Simple, transparent pricing built for everyday transaction awareness."
    >
      <div className="max-w-lg rounded-2xl border-2 border-[#1B3A6B] bg-white p-8 shadow-sm">
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
          MAIN PLAN
        </span>
        <h2 className="mt-3 text-2xl font-bold text-[#1B3A6B]">ALERT TANTRA Monthly</h2>
        <p className="mt-3 text-4xl font-bold text-slate-900">
          ₹2 <span className="text-base font-normal text-slate-500">/ month (INR)</span>
        </p>
        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
          Includes up to 5 authorized linked accounts, small-value debit/credit alerts where
          supplied by authorized partners, and multi-language push templates. Recurring mandates
          apply only where supported under the RBI e-mandate framework.
        </p>
        <Link
          href="/app/subscription"
          className="mt-6 inline-flex rounded-xl bg-[#1B3A6B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#152e56]"
        >
          View Plan Details →
        </Link>
      </div>
    </PublicSiteLayout>
  );
}
