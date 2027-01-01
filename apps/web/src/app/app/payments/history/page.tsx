'use client';

import Link from 'next/link';
import { useState } from 'react';
import { History } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, SurfaceCard } from '@/components/ui';

const FILTERS = ['ALL', 'SEND', 'RECEIVE', 'PENDING', 'FAILED', 'REFUNDED'] as const;

export default function PaymentHistoryPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('ALL');

  return (
    <CustomerShell
      title="UPI & Payment History"
      subtitle="Strictly separated from Bank Transaction Alerts so unverified notifications never mix with verified payments."
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`min-h-[36px] rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  filter === f
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <Link href="/app/transactions" className="text-xs font-medium text-sky-400 hover:underline">
            View Bank Transaction Alerts →
          </Link>
        </div>

        <SurfaceCard>
          <EmptyState
            icon={<History className="h-8 w-8" aria-hidden="true" />}
            title={`No ${filter === 'ALL' ? '' : `${filter.toLowerCase()} `}UPI payments recorded`}
            description="Verified payments, receipts, pending requests, and refunds appear here once an authorized payment provider confirms them server-side."
          />
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
