'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  Bell,
  Building2,
  CreditCard,
  HelpCircle,
  History,
  Home,
  LayoutDashboard,
  Lock,
  Send,
  User,
} from 'lucide-react';
import { BrandLogo, PartOneNoticeBanner, StatusBadge } from './ui';
import { MobileBottomNav } from './MobileBottomNav';

const NAV_ITEMS = [
  { href: '/app/home', label: 'Mobile Home', icon: Home },
  { href: '/app/payments', label: 'Payments', icon: Send },
  { href: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/app/banks', label: 'Bank Accounts', icon: Building2 },
  { href: '/app/transactions', label: 'Transactions', icon: History },
  { href: '/app/notifications', label: 'Notifications', icon: Bell },
  { href: '/app/subscription', label: 'Subscription', icon: CreditCard },
  { href: '/app/profile', label: 'Profile', icon: User },
  { href: '/app/security', label: 'Security', icon: Lock },
  { href: '/app/support', label: 'Help & Support', icon: HelpCircle },
];

export function CustomerShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="border-b border-slate-800/80 bg-[#0b1324] lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between px-5 py-4 lg:py-6">
            <BrandLogo />
            <StatusBadge label="PART 1" tone="amber" />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-6">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="hidden lg:block px-4 pb-6 mt-4 border-t border-slate-800/80 pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 mb-2">
              Onboarding Screens
            </p>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                ['Splash', '/app/splash'],
                ['Welcome', '/app/welcome'],
                ['Register', '/app/register'],
                ['Mobile', '/app/mobile'],
                ['OTP', '/app/verify-otp'],
                ['Login', '/app/login'],
                ['Forgot', '/app/forgot-password'],
                ['Reset', '/app/reset-password'],
                ['Recovery', '/app/recovery'],
                ['Edit Profile', '/app/profile/edit'],
                ['Devices', '/app/devices'],
                ['Sessions', '/app/sessions'],
                ['Logins', '/app/login-history'],
                ['Deletion', '/app/account-deletion'],
                ['Bank Dir.', '/app/banks/directory'],
                ['Add Bank', '/app/banks/add'],
                ['Discovery', '/app/banks/discovery'],
                ['Linked', '/app/banks/linked'],
                ['Unlink', '/app/banks/unlink'],
                ['Consents', '/app/consents'],
                ['C. History', '/app/consents/history'],
                ['Int. Status', '/app/integrations/status'],
                ['Tx Sources', '/app/integrations/sources'],
                ['Notif. Prefs', '/app/notifications/preferences'],
              ].map(([name, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1 text-slate-400 hover:text-white hover:border-slate-700"
                >
                  {name}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 min-w-0 px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-8 lg:pb-8">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
              <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
            </div>
            <Link
              href="/corporate"
              className="text-xs font-medium text-slate-400 hover:text-emerald-300 transition"
            >
              Corporate Portal →
            </Link>
          </div>
          <div className="mb-6">
            <PartOneNoticeBanner />
          </div>
          {children}
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
