import { FileText } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, SurfaceCard } from '@/components/ui';

export default function SubscriptionHistoryPage() {
  return (
    <CustomerShell
      title="Subscription History & Invoices"
      subtitle="Lifecycle audit trail, payment receipts, and downloadable invoices."
    >
      <SurfaceCard>
        <EmptyState
          icon={<FileText className="h-8 w-8" aria-hidden="true" />}
          title="No subscription payments or invoices yet"
          description="Backed by GET /api/v1/subscriptions/history and GET /api/v1/subscriptions/invoices. Test-mode payments are never labelled as real customer payments."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
