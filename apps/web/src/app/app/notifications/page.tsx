'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell, Search, Settings } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

const CATEGORIES = [
  'ALL',
  'DEBIT_ALERT',
  'CREDIT_ALERT',
  'SECURITY_ALERT',
  'BANK_ACCOUNT_ALERT',
  'CONSENT_ALERT',
  'SUBSCRIPTION_ALERT',
] as const;

export default function NotificationsScreen() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('ALL');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState('');

  return (
    <CustomerShell
      title="Notification Center"
      subtitle="Multi-channel alerts (FCM Android, APNs iOS, optional Email & SMS) with strict trust labelling."
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notifications..."
            aria-label="Search notifications"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="accent-emerald-500"
            />
            Unread only
          </label>
          <Link
            href="/app/notifications/preferences"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:border-emerald-500/40 transition"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            Preferences
          </Link>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {CATEGORIES.map((code) => (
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
            {code.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <SurfaceCard className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 mr-1">Trust Labels:</span>
          <StatusBadge label="Verified Bank/Partner Event" tone="emerald" />
          <StatusBadge label="Pending Verification" tone="amber" />
          <StatusBadge label="Unverified App Notification" tone="slate" />
          <StatusBadge label="System Notification" tone="neutral" />
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <EmptyState
          icon={<Bell className="h-8 w-8" aria-hidden="true" />}
          title="No notifications delivered yet"
          description="FCM (Android), APNs (iOS), optional SMS, and optional Email adapters are ready. No fabricated alerts are shown; notifications fire only for validated transactions."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
