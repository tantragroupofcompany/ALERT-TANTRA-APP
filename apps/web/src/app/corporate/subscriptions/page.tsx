import Link from 'next/link';
import { CreditCard, IndianRupee, RefreshCw, Users } from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporateSubscriptionsDashboard() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="EXECUTIVE SUBSCRIPTIONS & MRR" tone="slate" />
          </div>
          <Link href="/corporate" className="text-sm text-slate-400 hover:text-white">
            ← Executive & RBAC Hub
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <PartOneNoticeBanner text="Founder, CEO & MD, Chairman & Finance Admin oversight (RBAC: finance:subscriptions:read). Excludes test-mode payments from collected revenue; no customer bank credentials exposed." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Users, title: 'Total / Active Subscribers', value: '0 / 0', note: 'Pending / Cancelled / Expired: 0' },
            { icon: IndianRupee, title: 'Monthly Recurring Revenue', value: '₹0.00', note: 'ALERT TANTRA Monthly @ ₹2/mo' },
            { icon: CreditCard, title: 'Collected Payments', value: '₹0.00', note: 'Failed: 0 • Refunds: 0' },
            { icon: RefreshCw, title: 'Payment Provider Status', value: 'Not Configured', note: 'Razorpay / Cashfree / PhonePe PG' },
          ].map(({ icon: Icon, title, value, note }) => (
            <SurfaceCard key={title}>
              <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <p className="mt-3 text-2xl font-bold text-white">{value}</p>
              <p className="text-xs font-medium text-slate-300">{title}</p>
              <p className="mt-1 text-[11px] text-slate-500">{note}</p>
            </SurfaceCard>
          ))}
        </div>
      </main>
    </div>
  );
}
