import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function AccountDiscoveryPage() {
  return (
    <CustomerShell
      title="Account Discovery & Selection"
      subtitle="Pending authorized partner discovery results. Sandbox accounts are isolated and never treated as live."
    >
      <SurfaceCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Discovery Status</h2>
          <StatusBadge label="PENDING PARTNER AUTH" tone="amber" />
        </div>
        <EmptyState
          icon={<RefreshCw className="h-8 w-8" aria-hidden="true" />}
          title="Account discovery is awaiting authorized partner credentials"
          description="Live discovery calls POST /api/v1/bank-accounts/discovery. In non-production testing, an isolated sandbox preview adapter is available — never shown as a real linked bank account."
          action={
            <Link
              href="/app/consents"
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              Review Consent Screen →
            </Link>
          }
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
