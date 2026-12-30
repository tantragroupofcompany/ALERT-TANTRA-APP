import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function LinkedBankAccountsPage() {
  return (
    <CustomerShell
      title="Linked Bank Accounts"
      subtitle="Masked account numbers, consent status, expiry dates, and safe unlink controls."
    >
      <SurfaceCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Your Linked Accounts</h2>
          <StatusBadge label="0 LINKED" tone="neutral" />
        </div>
        <EmptyState
          icon={<Building2 className="h-8 w-8" aria-hidden="true" />}
          title="No bank accounts linked yet"
          description="Backed by GET /api/v1/bank-accounts. Full unmasked account numbers are never stored or displayed."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/app/banks/directory"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Add Bank Account
              </Link>
              <Link
                href="/app/banks/unlink"
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500 transition"
              >
                Unlink Confirmation Flow
              </Link>
            </div>
          }
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
