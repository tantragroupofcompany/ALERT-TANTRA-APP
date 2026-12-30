import { Building2 } from 'lucide-react';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

const PLANNED_BANKS = [
  { code: 'SBI', name: 'State Bank of India' },
  { code: 'HDFC', name: 'HDFC Bank' },
  { code: 'ICICI', name: 'ICICI Bank' },
  { code: 'AXIS', name: 'Axis Bank' },
  { code: 'KOTAK', name: 'Kotak Mahindra Bank' },
  { code: 'PNB', name: 'Punjab National Bank' },
];

export default function BankAccountsScreen() {
  return (
    <CustomerShell
      title="Bank Accounts"
      subtitle="Masked linked bank account directory and partner integration readiness status."
    >
      <SurfaceCard className="mb-6">
        <EmptyState
          icon={<Building2 className="h-8 w-8" aria-hidden="true" />}
          title="No bank accounts linked"
          description={COMPLIANCE_DISCLOSURES.authorizedIntegrationsOnly}
        />
      </SurfaceCard>

      <h2 className="text-base font-semibold text-white mb-3">
        Reference Bank Directory (Not Yet Integrated)
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PLANNED_BANKS.map((bank) => (
          <SurfaceCard key={bank.code} className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-white">{bank.name}</p>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{bank.code}</p>
            </div>
            <StatusBadge label="NOT ACTIVE" tone="amber" />
          </SurfaceCard>
        ))}
      </div>
    </CustomerShell>
  );
}
