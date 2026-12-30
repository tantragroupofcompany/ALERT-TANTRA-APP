import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

const SOURCES = [
  { priority: 1, title: 'Direct Bank Transaction Event API', status: 'CREDENTIALS PENDING', note: 'Primary authorized source once bank onboarding completes.' },
  { priority: 2, title: 'Authorized UPI / PSP Partner', status: 'AUTHORIZATION PENDING', note: 'Eligible ecosystem participants for UPI event delivery.' },
  { priority: 3, title: 'Authorized Payment / Banking Tech Partner', status: 'CONTRACT PENDING', note: 'Contractually authorized event providers.' },
  { priority: 4, title: 'Account Aggregator (AA)', status: 'DOCUMENTATION PENDING', note: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime },
];

export default function SupportedTransactionSourcesPage() {
  return (
    <CustomerShell
      title="Supported Transaction Sources"
      subtitle="Honest readiness status for bank, UPI/PSP, payment partner, and Account Aggregator event sources."
    >
      <div className="mb-5 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300">
        Your bank account linking and transaction-event integration status are tracked separately.
        ALERT TANTRA does <strong>not</strong> claim all PhonePe, Google Pay, or Indian bank
        transactions are captured until authorized provider coverage is live and verified.
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {SOURCES.map((s) => (
          <SurfaceCard key={s.title}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono text-emerald-400">PRIORITY {s.priority}</p>
                <h2 className="text-sm font-semibold text-white mt-0.5">{s.title}</h2>
              </div>
              <StatusBadge label={s.status} tone="amber" />
            </div>
            <p className="mt-3 text-xs text-slate-400 leading-relaxed">{s.note}</p>
          </SurfaceCard>
        ))}
      </div>
    </CustomerShell>
  );
}
