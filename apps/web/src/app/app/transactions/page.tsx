import { History } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, SurfaceCard } from '@/components/ui';

export default function TransactionHistoryScreen() {
  return (
    <CustomerShell
      title="Transaction History"
      subtitle="Chronological ledger of verified partner transactions and clearly labelled source types."
    >
      <SurfaceCard>
        <EmptyState
          icon={<History className="h-8 w-8" aria-hidden="true" />}
          title="No transaction history available"
          description="ALERT TANTRA never displays fabricated transactions as genuine bank events. Once authorized bank, PSP, or consent-based Account Aggregator integrations are enabled in later parts, your history will appear here."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
