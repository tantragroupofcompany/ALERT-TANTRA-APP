'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  Crown,
  HeadphonesIcon,
  Landmark,
  LayoutDashboard,
  ShieldCheck,
  Users,
  Webhook,
  Bell,
  CreditCard,
  Activity,
} from 'lucide-react';
import { BRAND } from '@alert-tantra/shared';

const CORP_NAV = [
  { href: '/corporate/founder', label: 'Founder Dashboard', icon: Crown },
  { href: '/corporate/ceo', label: 'CEO & MD Dashboard', icon: Briefcase },
  { href: '/corporate/chairman', label: 'Chairman Dashboard', icon: Landmark },
  { href: '/corporate/staff', label: 'Staff Workspace', icon: LayoutDashboard },
  { href: '/corporate/employees', label: 'Employee & HR', icon: Users },
  { href: '/corporate/support', label: 'Customer Support', icon: HeadphonesIcon },
  { href: '/corporate/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { href: '/corporate/banking', label: 'Bank Integrations', icon: Building2 },
  { href: '/corporate/integrations', label: 'Event Webhooks', icon: Webhook },
  { href: '/corporate/transactions', label: 'Tx Processing', icon: Activity },
  { href: '/corporate/notifications', label: 'Notifications', icon: Bell },
  { href: '/corporate/subscriptions', label: 'Subscriptions & MRR', icon: CreditCard },
  { href: '/corporate', label: 'RBAC Matrix', icon: ShieldCheck },
];

export function CorporateShell({
  roleBadge,
  title,
  subtitle,
  children,
}: {
  roleBadge: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex flex-col lg:flex-row min-h-screen">
        {/* Navy Corporate Sidebar (#1B3A6B) with Orange Active Indicator */}
        <aside className="bg-[#1B3A6B] text-white lg:w-64 shrink-0 flex flex-col">
          <div className="px-5 py-5 border-b border-white/10">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-sm font-bold tracking-[0.14em]">{BRAND.name}</span>
                <span className="text-[10px] text-orange-300 mt-0.5 uppercase tracking-wider">
                  {roleBadge}
                </span>
              </span>
            </Link>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:py-4">
            {CORP_NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition border-l-4 ${
                    active
                      ? 'border-orange-500 bg-white/15 text-white'
                      : 'border-transparent text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="hidden lg:block mt-auto px-5 py-4 border-t border-white/10 text-[11px] text-slate-300">
            <Link href="/corporate/login" className="hover:text-orange-300 block mb-1">
              Corporate Login →
            </Link>
            <Link href="/" className="hover:text-orange-300 block">
              ← Corporate Website
            </Link>
          </div>
        </aside>

        {/* Light Enterprise Main Area */}
        <main className="flex-1 p-5 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-orange-100 text-orange-700 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                {roleBadge}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-[#1B3A6B]">{title}</h1>
              <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
            </div>
            <span className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
              RBAC Enforced Server-Side • Live DB Counts Only
            </span>
          </div>

          <div
            role="note"
            className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          >
            <strong>Honest Empty State Notice:</strong> Live database counts appear once connected
            to PostgreSQL. Zero fake customers, fake revenue, or unmasked bank credentials are ever
            displayed. Frontend navigation never replaces server-side RBAC checks.
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
