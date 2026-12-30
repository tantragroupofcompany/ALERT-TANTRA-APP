import Link from 'next/link';
import { Building2, FileCheck2, Link2, Search, ShieldAlert } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function BankAccountsDashboard() {
  return (
    <CustomerShell
      title="Bank Accounts Dashboard"
      subtitle="Browse supported Indian banks, initiate authorized partner linking, and manage explicit consents."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {[
          { label: 'Supported Banks Directory', href: '/app/banks/directory', icon: Search, badge: 'DIRECTORY' },
          { label: 'Add Bank Account', href: '/app/banks/add', icon: Link2, badge: 'WIZARD' },
          { label: 'Manage Consents', href: '/app/consents', icon: FileCheck2, badge: 'CONSENT' },
          { label: 'Integration Status', href: '/app/integrations/status', icon: ShieldAlert, badge: 'LIVE STATUS' },
        ].map(({ label, href, icon: Icon, badge }) => (
          <Link key={href} href={href} className="block group">
            <SurfaceCard className="h-full group-hover:border-emerald-500/40 transition">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <StatusBadge label={badge} tone="slate" />
              </div>
              <p className="mt-3 text-sm font-semibold text-white">{label}</p>
            </SurfaceCard>
          </Link>
        ))}
      </div>

      <SurfaceCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-white">Linked Bank Accounts</h2>
          <StatusBadge label="0 LIVE ACCOUNTS" tone="amber" />
        </div>
        <EmptyState
          icon={<Building2 className="h-8 w-8" aria-hidden="true" />}
          title="No live bank accounts linked"
          description="Live bank linking requires authorized Account Aggregator / banking partner agreements and explicit customer consent. No fake accounts are shown as genuine links."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/app/banks/directory"
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Browse Bank Directory
              </Link>
              <Link
                href="/app/banks/linked"
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
              >
                View Linked Accounts Page
              </Link>
            </div>
          }
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
