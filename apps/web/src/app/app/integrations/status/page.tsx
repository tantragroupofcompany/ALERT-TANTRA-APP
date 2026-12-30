import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function BankIntegrationStatusPage() {
  return (
    <CustomerShell
      title="Bank Integration Status"
      subtitle="Transparent live status of authorized banking, Account Aggregator, and partner integrations."
    >
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { label: 'Live Bank Integrations', status: 'NOT ACTIVE', tone: 'amber' as const, note: 'Awaiting commercial agreements & partner credentials.' },
          { label: 'Account Aggregator (AA)', status: 'ARCHITECTURE READY', tone: 'slate' as const, note: 'ALERT TANTRA is not an RBI-licensed AA or FIU.' },
          { label: 'Real-Time Event Delivery', status: 'NOT GUARANTEED', tone: 'amber' as const, note: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime },
          { label: 'Sandbox Mock Adapter', status: 'NON-PROD ONLY', tone: 'emerald' as const, note: 'Hard-blocked in production; never shown as real bank accounts.' },
        ].map((item) => (
          <SurfaceCard key={item.label}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">{item.label}</h2>
              <StatusBadge label={item.status} tone={item.tone} />
            </div>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">{item.note}</p>
          </SurfaceCard>
        ))}
      </div>
    </CustomerShell>
  );
}
