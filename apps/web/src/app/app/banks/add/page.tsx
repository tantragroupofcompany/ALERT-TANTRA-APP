import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { SurfaceCard } from '@/components/ui';

const STEPS = [
  'Select a supported bank from the Bank Directory',
  'Verify integration availability (no false "Available" badges)',
  'Redirect through an authorized Account Aggregator / partner',
  'Discover and review masked account details only',
  'Explicitly approve consent scope, frequency & expiry',
  'Link status confirmed only after partner verification',
];

export default function AddBankAccountPage() {
  return (
    <CustomerShell
      title="Add Bank Account"
      subtitle="Authorized partner connection flow — zero bank passwords, UPI PINs, or ATM PINs collected."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm mb-3">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Authorized 6-Step Linking Flow
          </div>
          <ol className="space-y-3 text-xs text-slate-300 list-decimal pl-5 leading-relaxed">
            {STEPS.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/app/banks/discovery"
              className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Preview Account Discovery
            </Link>
            <Link
              href="/app/consents"
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
            >
              Preview Consent Flow
            </Link>
          </div>
        </SurfaceCard>
        <SurfaceCard className="border-amber-500/30">
          <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm mb-2">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Never Requested By ALERT TANTRA
          </div>
          <ul className="space-y-2 text-xs text-slate-300 list-disc pl-5">
            <li>Internet banking passwords</li>
            <li>UPI PINs or ATM PINs</li>
            <li>Bank transaction OTPs</li>
            <li>Card PINs or security answers</li>
          </ul>
          <p className="mt-4 text-xs text-slate-400">
            ALERT TANTRA is not claiming to be an RBI-licensed Account Aggregator or FIU. Live
            linking requires an authorized integration partner.
          </p>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
