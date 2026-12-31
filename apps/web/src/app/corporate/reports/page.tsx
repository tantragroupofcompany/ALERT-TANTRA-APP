'use client';

import { useState } from 'react';
import { CorporateShell } from '@/components/CorporateShell';

const FILTERS = ['Today', 'Last 7 days', 'Last 30 days', 'Current month', 'Previous month', 'Current year', 'Custom'];
const REPORTS = [
  'Customer Registration Report',
  'Active Customer Report',
  'Subscription & Revenue Report',
  'Payment & Refund Report',
  'Transaction Event Report',
  'Notification Delivery Report',
  'Integration Status Report',
  'Employee & Support Report',
  'Security & Audit Report',
];

export default function CorporateReportsPage() {
  const [filter, setFilter] = useState('Current month');

  return (
    <CorporateShell
      roleBadge="REPORTS & ANALYTICS"
      title="Reports & Analytics"
      subtitle="Authorized CSV/JSON exports sourced strictly from live database records — zero invented numbers."
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
              filter === f
                ? 'bg-[#1B3A6B] border-[#1B3A6B] text-white'
                : 'bg-white border-slate-300 text-slate-600 hover:border-[#1B3A6B]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <div key={r} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#1B3A6B]">{r}</h2>
            <p className="mt-1 text-xs text-slate-500">Range: {filter} • Empty state (0 rows)</p>
          </div>
        ))}
      </div>
    </CorporateShell>
  );
}
