import Link from 'next/link';
import { Bell, Mail, MessageSquare, Smartphone } from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporateNotificationsDashboard() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="NOTIFICATION SYSTEM OVERSIGHT" tone="slate" />
          </div>
          <Link href="/corporate" className="text-sm text-slate-400 hover:text-white">
            ← RBAC Matrix
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
        <PartOneNoticeBanner text="Aggregate notification metrics & provider health protected by RBAC. Private notification payloads and FCM/APNs credentials are never exposed." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Smartphone, title: 'Android FCM', status: 'NOT CONFIGURED', tone: 'amber' as const, note: 'Awaiting Firebase Admin creds' },
            { icon: Bell, title: 'iOS APNs', status: 'PENDING CONFIG', tone: 'amber' as const, note: 'Awaiting Apple Developer key' },
            { icon: MessageSquare, title: 'Optional SMS', status: 'NOT CONFIGURED', tone: 'slate' as const, note: 'DLT template & provider required' },
            { icon: Mail, title: 'Optional Email', status: 'NOT CONFIGURED', tone: 'slate' as const, note: 'Verified sender domain required' },
          ].map(({ icon: Icon, title, status, tone, note }) => (
            <SurfaceCard key={title}>
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <StatusBadge label={status} tone={tone} />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">{title}</p>
              <p className="mt-1 text-xs text-slate-500">{note}</p>
            </SurfaceCard>
          ))}
        </div>
      </main>
    </div>
  );
}
