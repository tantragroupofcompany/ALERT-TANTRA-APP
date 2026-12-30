import Link from 'next/link';
import { Building2, FileCheck2, ShieldAlert, Wrench } from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporateBankingDashboard() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="CORPORATE BANKING & CONSENT" tone="slate" />
          </div>
          <Link href="/corporate" className="text-sm text-slate-400 hover:text-white">
            ← RBAC Matrix
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <PartOneNoticeBanner text="Aggregate oversight only — protected by Part 1 RBAC. Employees cannot view bank passwords, PINs, OTPs, or unmasked customer account numbers." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Building2, title: 'Bank Directory', metric: '13 Seeded', note: '0 live / 5 pending / 5 coming soon / 3 not supported' },
            { icon: Wrench, title: 'Partner Health', metric: 'Not Configured', note: 'GET /api/v1/corporate/banking/overview' },
            { icon: FileCheck2, title: 'Consent Monitoring', metric: 'Aggregate Only', note: 'GET /api/v1/corporate/banking/consents' },
            { icon: ShieldAlert, title: 'Callback Security', metric: 'HMAC + Skew', note: 'Replay & signature rejections logged' },
          ].map(({ icon: Icon, title, metric, note }) => (
            <SurfaceCard key={title}>
              <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <p className="mt-3 text-lg font-bold text-white">{metric}</p>
              <p className="text-xs font-medium text-slate-300">{title}</p>
              <p className="mt-1 text-[11px] text-slate-500">{note}</p>
            </SurfaceCard>
          ))}
        </div>
      </main>
    </div>
  );
}
