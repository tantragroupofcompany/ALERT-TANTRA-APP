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
      subtitle="Overview of your linked bank accounts, verified transaction alerts, and notification status."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 mb-6">
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Linked Accounts</span>
            <Building2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-3xl font-bold text-white">0</p>
          <p className="mt-1 text-xs text-slate-500">Awaiting authorized partner integration</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Notification Status</span>
            <Bell className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <StatusBadge label="PROVIDER NOT CONFIGURED" tone="amber" />
          </div>
          <p className="mt-2 text-xs text-slate-500">FCM / APNs configured in later parts</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Subscription Status</span>
            <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-3">
            <StatusBadge label="BILLING INACTIVE (PART 1)" tone="slate" />
          </div>
          <p className="mt-2 text-xs text-slate-500">No charges active in foundation phase</p>
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Alert Verification Mode</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-white">Strict Source Labelling</p>
          <p className="mt-1 text-xs text-slate-500">Bank-verified vs app-derived separated</p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Latest Verified Transaction Alerts</h2>
          <StatusBadge label="EMPTY STATE" tone="neutral" />
        </div>
        <EmptyState
          title="No verified transaction alerts yet"
          description="Live bank, UPI, PSP, and Account Aggregator connections are not active in Part 1. Once authorized partners are linked, verified alerts (such as small-value ₹0.50 debits) will appear here."
          action={
            <Link
              href="/app/banks"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              View Bank Integration Readiness
            </Link>
          }
        />
      </SurfaceCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center gap-2 mb-4">
            <ArrowUpRight className="h-4 w-4 text-rose-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Recent Debit Transactions</h2>
          </div>
          <EmptyState
            title="No debit records"
            description="No debit transactions exist yet. Demo data is never displayed as genuine customer debits."
          />
        </SurfaceCard>
        <SurfaceCard>
          <div className="flex items-center gap-2 mb-4">
            <ArrowDownRight className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Recent Credit Transactions</h2>
          </div>
          <EmptyState
            title="No credit records"
            description="No credit transactions exist yet. Connect an authorized partner in future phases to populate verified credits."
          />
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
