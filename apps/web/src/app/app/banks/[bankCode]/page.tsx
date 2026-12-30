import Link from 'next/link';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default async function BankDetailsPage({
  params,
}: {
  params: Promise<{ bankCode: string }>;
}) {
  const { bankCode } = await params;
  const code = bankCode.toUpperCase();

  return (
    <CustomerShell
      title={`Bank Details — ${code}`}
      subtitle="Integration availability, supported authorization type, and linking readiness."
    >
      <SurfaceCard className="max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white font-mono">{code}</h2>
            <p className="text-xs text-slate-400">Integration Type: Authorized AA / Partner (Pending)</p>
          </div>
          <StatusBadge label="INTEGRATION PENDING" tone="amber" />
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Your selected bank is not yet live for automated account linking. ALERT TANTRA will never
          ask for your internet banking password, UPI PIN, ATM PIN, or bank OTP.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/app/banks/add"
            className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
          >
            Open Linking Wizard (Preview)
          </Link>
          <Link
            href="/app/banks/directory"
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
          >
            ← Back to Directory
          </Link>
        </div>
      </SurfaceCard>
    </CustomerShell>
  );
}
