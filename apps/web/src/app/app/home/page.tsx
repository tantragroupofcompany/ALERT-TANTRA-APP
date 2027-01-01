'use client';

import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Building2,
  CreditCard,
  HelpCircle,
  History,
  QrCode,
  ScanLine,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { BRAND, UPI_AUTHORIZATION_NOTICE } from '@alert-tantra/shared';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { StatusBadge } from '@/components/ui';

const SHORTCUTS = [
  { href: '/app/payments/send', label: 'Send Money', icon: ArrowUpRight, tone: 'bg-[#1B3A6B] text-white' },
  { href: '/app/payments/receive', label: 'Receive Money', icon: ArrowDownLeft, tone: 'bg-emerald-600 text-white' },
  { href: '/app/payments/scan', label: 'Scan & Pay', icon: ScanLine, tone: 'bg-orange-500 text-white' },
  { href: '/app/payments/receive#qr', label: 'My QR Code', icon: QrCode, tone: 'bg-slate-800 text-emerald-300' },
  { href: '/app/payments/methods', label: 'Bank Accounts', icon: Building2, tone: 'bg-slate-800 text-sky-300' },
  { href: '/app/payments/history', label: 'History', icon: History, tone: 'bg-slate-800 text-amber-300' },
];

export default function MobileHomePage() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50 pb-24 lg:pb-10">
      {/* Top App Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#1B3A6B] px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] shadow-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Link href="/app/home" className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-orange-400/40">
              <ShieldCheck className="h-5 w-5 text-orange-400" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="truncate text-sm font-bold tracking-[0.12em] text-white">
                {BRAND.name}
              </span>
              <span className="truncate text-[10px] text-orange-200">
                Independent Alerts &amp; Payments
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/app/notifications"
              aria-label="Notifications"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/app/support"
              aria-label="Help and Support"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/app/profile"
              aria-label="Customer Profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white hover:bg-orange-400 transition"
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-5">
        {/* Hero Banner */}
        <section className="rounded-2xl border border-orange-500/30 bg-gradient-to-br from-[#1B3A6B] to-[#0f172a] p-5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-orange-300">
                Transaction Awareness
              </p>
              <h1 className="mt-1 text-xl font-bold text-white">
                Every Transaction. Every Alert.
              </h1>
              <p className="mt-1 text-xs text-slate-200/90 leading-relaxed">
                Receive independent debit &amp; credit alerts even for ₹0.50 UPI payments when bank SMS is unavailable — strictly through authorized integrations.
              </p>
            </div>
            <StatusBadge label="PREVIEW" tone="amber" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/app/payments/scan"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-400 transition"
            >
              <ScanLine className="h-4 w-4" aria-hidden="true" />
              Scan &amp; Pay
            </Link>
            <Link
              href="/app/banks"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Link Bank
            </Link>
          </div>
        </section>

        {/* Payment Shortcuts Grid */}
        <section className="rounded-2xl border border-slate-800 bg-[#0f172a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Money &amp; Payments</h2>
            <Link href="/app/payments" className="text-xs font-medium text-emerald-400 hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {SHORTCUTS.map(({ href, label, icon: Icon, tone }) => (
              <Link
                key={href}
                href={href}
                className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-2.5 text-center transition hover:border-slate-700 active:scale-[0.98]"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-medium text-slate-200 leading-tight">{label}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ALERT TANTRA Features */}
        <section className="rounded-2xl border border-slate-800 bg-[#0f172a] p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">ALERT TANTRA Features</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: '/app/transactions?type=DEBIT', label: 'Debit Alerts', desc: 'Verified debit events' },
              { href: '/app/transactions?type=CREDIT', label: 'Credit Alerts', desc: 'Verified credit events' },
              { href: '/app/banks/linked', label: 'Linked Accounts', desc: '0 live accounts yet' },
              { href: '/app/notifications', label: 'Notification History', desc: 'Push & in-app logs' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 hover:border-emerald-500/40 transition"
              >
                <p className="text-xs font-semibold text-white">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{item.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ₹2/month Subscription Card */}
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">ALERT TANTRA Monthly</p>
                <p className="text-xs text-emerald-200/90">₹2.00 / month · Status: Not Active</p>
              </div>
            </div>
            <Link
              href="/app/subscription"
              className="shrink-0 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Manage
            </Link>
          </div>
        </section>

        {/* Recent Activity (Honest Empty State) */}
        <section className="rounded-2xl border border-slate-800 bg-[#0f172a] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Recent Activity</h2>
            <Link href="/app/transactions" className="text-xs text-emerald-400 hover:underline">
              All transactions →
            </Link>
          </div>
          <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 px-4 py-7 text-center">
            <Wallet className="h-6 w-6 text-slate-500 mb-2" aria-hidden="true" />
            <p className="text-xs font-medium text-slate-300">No verified transactions or payments yet</p>
            <p className="mt-1 text-[11px] text-slate-500 max-w-xs">
              Genuine events appear here only after authorized bank/UPI partner confirmation. Demo transactions are never shown as live.
            </p>
          </div>
        </section>

        {/* Honest Authorization Disclosure */}
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-100/90 leading-relaxed">
          {UPI_AUTHORIZATION_NOTICE}
        </p>
      </main>

      <MobileBottomNav />
    </div>
  );
}
