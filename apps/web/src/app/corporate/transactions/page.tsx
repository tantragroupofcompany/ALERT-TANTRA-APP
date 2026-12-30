import Link from 'next/link';
import { Activity, AlertTriangle, CheckCircle2, Scale } from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporateTransactionsDashboard() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="TRANSACTION PROCESSING & RECON" tone="slate" />
          </div>
          <Link href="/corporate" className="text-sm text-slate-400 hover:text-white">
            ← RBAC Matrix
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <PartOneNoticeBanner text="Aggregate transaction engine monitoring protected by RBAC. Full account numbers, credentials, and raw provider payloads are never exposed." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Activity, title: 'Received / Processed', value: '0 / 0', note: 'GET /transaction-processing/status' },
            { icon: CheckCircle2, title: 'Duplicates Blocked', value: '0', note: 'Idempotency + external tx ref' },
            { icon: AlertTriangle, title: 'Open Exceptions', value: '0', note: 'GET /admin/transaction-exceptions' },
            { icon: Scale, title: 'Reconciliation Reports', value: '0', note: 'POST /reconciliation/run' },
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
