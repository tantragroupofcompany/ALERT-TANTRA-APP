import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, CreditCard, History, QrCode, ScanLine, ShieldAlert } from 'lucide-react';
import { UPI_AUTHORIZATION_NOTICE } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function PaymentsHubPage() {
  return (
    <CustomerShell
      title="UPI & Payments"
      subtitle="Mobile-first Send, Receive, Scan & Pay, QR, and payment method readiness."
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100/90">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-amber-300">Provider Status: NOT CONFIGURED (Preview Mode)</p>
            <p className="mt-1 leading-relaxed">{UPI_AUTHORIZATION_NOTICE}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { href: '/app/payments/send', title: 'Send Money', desc: 'Validate UPI ID, review amount & initiate via authorized flow (zero PIN storage).', icon: ArrowUpRight, badge: 'PREVIEW' },
            { href: '/app/payments/receive', title: 'Receive Money', desc: 'Payment requests, share/copy details, and provider-gated QR status.', icon: ArrowDownLeft, badge: 'NOT PROVISIONED' },
            { href: '/app/payments/scan', title: 'Scan & Pay', desc: 'Camera QR scanner with safe upi://pay validator and paste fallback.', icon: ScanLine, badge: 'SAFE PARSER' },
            { href: '/app/payments/receive#qr', title: 'My QR Code', desc: 'Shows real receivable QR only when provisioned by an authorized PSP.', icon: QrCode, badge: 'PENDING' },
            { href: '/app/payments/history', title: 'Payment History', desc: 'Sent, received, pending, failed & refunded payments (separate from bank alerts).', icon: History, badge: 'ISOLATED' },
            { href: '/app/payments/methods', title: 'Payment Methods', desc: 'Linked bank accounts, provider status & consent controls (no PIN/password).', icon: CreditCard, badge: 'SECURED' },
          ].map(({ href, title, desc, icon: Icon, badge }) => (
            <Link key={href} href={href} className="group block">
              <SurfaceCard className="h-full transition group-hover:border-emerald-500/40">
                <div className="flex items-start justify-between gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B3A6B] text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <StatusBadge label={badge} tone="amber" />
                </div>
                <h2 className="mt-3 text-base font-semibold text-white">{title}</h2>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">{desc}</p>
              </SurfaceCard>
            </Link>
          ))}
        </div>
      </div>
    </CustomerShell>
  );
}
