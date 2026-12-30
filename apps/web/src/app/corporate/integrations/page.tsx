import Link from 'next/link';
import { Activity, Building2, ShieldAlert, Webhook } from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporateIntegrationsDashboard() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="INTEGRATIONS & EVENT MONITORING" tone="slate" />
          </div>
          <Link href="/corporate" className="text-sm text-slate-400 hover:text-white">
            ← RBAC Matrix
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <PartOneNoticeBanner text="Aggregate monitoring for Founder, CEO & MD, Chairman, Technical Admin & Security/Compliance roles. Full customer account numbers, credentials, and tokens are never exposed." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Building2, title: 'Production Active Partners', value: '0', sub: 'Awaiting legal, contract & creds' },
            { icon: Webhook, title: 'Received Events', value: '0', sub: 'GET /corporate/integrations/events' },
            { icon: Activity, title: 'Failed Processing Jobs', value: '0', sub: 'Bounded 3-retry dead-letter queue' },
            { icon: ShieldAlert, title: 'Security Rejections', value: '0', sub: 'Signature, missing auth & replay' },
          ].map(({ icon: Icon, title, value, sub }) => (
            <SurfaceCard key={title}>
              <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <p className="mt-3 text-2xl font-bold text-white">{value}</p>
              <p className="text-xs font-medium text-slate-300">{title}</p>
              <p className="mt-1 text-[11px] text-slate-500">{sub}</p>
            </SurfaceCard>
          ))}
        </div>
      </main>
    </div>
  );
}
