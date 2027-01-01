import Link from 'next/link';
import { Building2, Lock, ShieldCheck } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function PaymentMethodsPage() {
  return (
    <CustomerShell
      title="Bank Accounts & Payment Methods"
      subtitle="Manage linked accounts, UPI provider status, and consents — never stores UPI/ATM PINs."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Building2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
              Linked Bank Accounts
            </h2>
            <StatusBadge label="0 LIVE" tone="amber" />
          </div>
          <p className="mt-2 text-xs text-slate-400 leading-relaxed">
            No bank account is linked through a live authorized integration yet. Browse supported bank statuses and consent workflows in Bank Accounts.
          </p>
          <Link href="/app/banks" className="mt-4 inline-block text-xs font-medium text-emerald-400 hover:underline">
            Manage Bank Accounts →
          </Link>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              UPI &amp; Payment Providers
            </h2>
            <StatusBadge label="NOT CONFIGURED" tone="amber" />
          </div>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li className="flex justify-between"><span>Razorpay PG</span><span className="text-amber-300">Pending creds</span></li>
            <li className="flex justify-between"><span>Cashfree PG</span><span className="text-amber-300">Pending creds</span></li>
            <li className="flex justify-between"><span>PhonePe PG</span><span className="text-amber-300">Pending creds</span></li>
            <li className="flex justify-between"><span>Direct P2P / TPAP</span><span className="text-amber-300">Authorization pending</span></li>
          </ul>
        </SurfaceCard>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400">
        <Lock className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
        <span>ALERT TANTRA never asks for or stores UPI PINs, ATM PINs, card PINs, internet banking passwords, or bank OTPs.</span>
      </p>
    </CustomerShell>
  );
}
