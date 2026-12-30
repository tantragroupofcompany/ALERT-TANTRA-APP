'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

type Category = 'ALL' | 'PUBLIC_SECTOR' | 'PRIVATE_SECTOR' | 'SMALL_FINANCE' | 'PAYMENTS_BANK' | 'COOPERATIVE';

const DIRECTORY = [
  { code: 'SBI', name: 'State Bank of India', category: 'PUBLIC_SECTOR', catLabel: 'Public Sector', status: 'INTEGRATION_PENDING' },
  { code: 'PNB', name: 'Punjab National Bank', category: 'PUBLIC_SECTOR', catLabel: 'Public Sector', status: 'INTEGRATION_PENDING' },
  { code: 'BOB', name: 'Bank of Baroda', category: 'PUBLIC_SECTOR', catLabel: 'Public Sector', status: 'COMING_SOON' },
  { code: 'CANARA', name: 'Canara Bank', category: 'PUBLIC_SECTOR', catLabel: 'Public Sector', status: 'COMING_SOON' },
  { code: 'HDFC', name: 'HDFC Bank', category: 'PRIVATE_SECTOR', catLabel: 'Private Sector', status: 'INTEGRATION_PENDING' },
  { code: 'ICICI', name: 'ICICI Bank', category: 'PRIVATE_SECTOR', catLabel: 'Private Sector', status: 'INTEGRATION_PENDING' },
  { code: 'AXIS', name: 'Axis Bank', category: 'PRIVATE_SECTOR', catLabel: 'Private Sector', status: 'INTEGRATION_PENDING' },
  { code: 'KOTAK', name: 'Kotak Mahindra Bank', category: 'PRIVATE_SECTOR', catLabel: 'Private Sector', status: 'COMING_SOON' },
  { code: 'AU_SFB', name: 'AU Small Finance Bank', category: 'SMALL_FINANCE', catLabel: 'Small Finance', status: 'COMING_SOON' },
  { code: 'EQUITAS', name: 'Equitas Small Finance Bank', category: 'SMALL_FINANCE', catLabel: 'Small Finance', status: 'NOT_SUPPORTED' },
  { code: 'AIRTEL_PB', name: 'Airtel Payments Bank', category: 'PAYMENTS_BANK', catLabel: 'Payments Bank', status: 'COMING_SOON' },
  { code: 'IPPB', name: 'India Post Payments Bank', category: 'PAYMENTS_BANK', catLabel: 'Payments Bank', status: 'NOT_SUPPORTED' },
  { code: 'SARASWAT', name: 'Saraswat Cooperative Bank', category: 'COOPERATIVE', catLabel: 'Cooperative', status: 'NOT_SUPPORTED' },
];

const FILTERS: Array<[Category, string]> = [
  ['ALL', 'All Banks'],
  ['PUBLIC_SECTOR', 'Public Sector'],
  ['PRIVATE_SECTOR', 'Private Sector'],
  ['SMALL_FINANCE', 'Small Finance'],
  ['PAYMENTS_BANK', 'Payments Banks'],
  ['COOPERATIVE', 'Cooperative Banks'],
];

export default function BankDirectoryPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('ALL');

  const filtered = DIRECTORY.filter((b) => {
    if (category !== 'ALL' && b.category !== category) return false;
    if (query.trim() && !`${b.name} ${b.code}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <CustomerShell
      title="Supported Banks Directory"
      subtitle="Search Indian banks by name or category. No bank is marked Available until authorized integration is live."
    >
      <div className="mb-5 space-y-3">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bank name or code (e.g., SBI, HDFC)..."
            aria-label="Search bank directory"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setCategory(code)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                category === code
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((bank) => (
          <Link key={bank.code} href={`/app/banks/${bank.code.toLowerCase()}`} className="block group">
            <SurfaceCard className="h-full group-hover:border-emerald-500/40 transition">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-white">{bank.name}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-0.5">{bank.code} • {bank.catLabel}</p>
                </div>
                <StatusBadge
                  label={bank.status.replace(/_/g, ' ')}
                  tone={bank.status === 'NOT_SUPPORTED' ? 'rose' : 'amber'}
                />
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {bank.status === 'NOT_SUPPORTED'
                  ? 'Your selected bank is not yet supported.'
                  : 'Authorized partner integration required.'}
              </p>
            </SurfaceCard>
          </Link>
        ))}
      </div>
    </CustomerShell>
  );
}
