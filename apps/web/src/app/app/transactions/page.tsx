'use client';

import { useState } from 'react';
import { History, Search } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

const TYPE_FILTERS = ['ALL', 'DEBIT', 'CREDIT', 'UPI', 'BANK_TRANSFER', 'ATM', 'DEBIT_CARD'] as const;

export default function TransactionHistoryScreen() {
  const [filter, setFilter] = useState<(typeof TYPE_FILTERS)[number]>('ALL');
  const [query, setQuery] = useState('');

  return (
    <CustomerShell
      title="Transaction History"
      subtitle="Search and filter verified partner transactions with exact ₹0.10 / ₹0.50 decimal precision."
    >
      <div className="mb-5 space-y-3">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reference, UPI ref, or merchant..."
            aria-label="Search transactions"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setFilter(code)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                filter === code
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {code.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      <SurfaceCard className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 mr-1">Verification Labels:</span>
          <StatusBadge label="Verified Bank/Partner Event" tone="emerald" />
          <StatusBadge label="Pending Verification" tone="amber" />
          <StatusBadge label="Unverified Source" tone="slate" />
          <StatusBadge label="Failed Processing" tone="rose" />
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <EmptyState
          icon={<History className="h-8 w-8" aria-hidden="true" />}
          title="No verified transactions available"
          description="Demo or simulated events are never mixed into genuine transaction history. Connect an authorized bank/PSP integration to populate live records."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
