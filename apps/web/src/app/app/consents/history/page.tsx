import { History } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, SurfaceCard } from '@/components/ui';

export default function ConsentHistoryPage() {
  return (
    <CustomerShell
      title="Consent History, Renew & Revoke"
      subtitle="Immutable timeline of customer consent approvals, renewals, expirations, rejections, and revocations."
    >
      <SurfaceCard>
        <EmptyState
          icon={<History className="h-8 w-8" aria-hidden="true" />}
          title="No consent history loaded"
          description="Backed by GET /api/v1/consents, POST /api/v1/consents/:id/renew, and POST /api/v1/consents/:id/revoke."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
