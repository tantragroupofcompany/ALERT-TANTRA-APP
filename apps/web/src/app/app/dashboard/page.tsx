import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Building2,
  CreditCard,
  ShieldCheck,
} from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CustomerDashboard() {
  return (
    <CustomerShell
      title="Customer Dashboard"
      subtitle="Validated transaction totals (excluding demo data), linked accounts, and latest event status."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Debit (Selected Period)</span>
            <ArrowUpRight className="h-4 w-4 text-rose-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">₹0.00</p>
          <p className="mt-1 text-xs text-slate-500">Current month • Excludes demo data</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Credit (Selected Period)</span>
            <ArrowDownRight className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">₹0.00</p>
          <p className="mt-1 text-xs text-slate-500">Current month • Exact minor-unit sum</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Verified / Pending Count</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">0 / 0</p>
          <p className="mt-1 text-xs text-slate-500">0 verified • 0 pending verification</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Linked Accounts & Status</span>
            <Building2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <StatusBadge label="0 LIVE • PART 5 READY" tone="amber" />
          </div>
          <p className="mt-2 text-xs text-slate-500">Notifications move to Part 6</p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Latest Processed Transactions</h2>
          <StatusBadge label="EMPTY STATE" tone="neutral" />
        </div>
        <EmptyState
          icon={<Bell className="h-8 w-8" aria-hidden="true" />}
          title="No verified transactions processed yet"
          description="Part 5 delivers the transaction detection, exact-decimal validation, account matching, duplicate prevention, and reconciliation engine. Part 6 will deliver push notifications."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/app/transactions"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Open Transaction History
              </Link>
              <Link
                href="/app/banks"
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
              >
                View Bank Readiness
              </Link>
            </div>
          }
        />
      </SurfaceCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Subscription Billing
          </div>
          <p className="mt-2 text-xs text-slate-400">Inactive in Part 5. No customers are charged.</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Strict Data Integrity
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Exact PostgreSQL Decimal / BigInt paise arithmetic. Zero fabricated transactions.
          </p>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
