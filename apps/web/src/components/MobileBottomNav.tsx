'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Home, History, Send, User } from 'lucide-react';

const ITEMS = [
  { href: '/app/home', label: 'Home', icon: Home, match: (p: string) => p === '/app/home' || p === '/app/dashboard' },
  { href: '/app/payments', label: 'Payments', icon: Send, match: (p: string) => p.startsWith('/app/payments') },
  { href: '/app/transactions', label: 'Transactions', icon: History, match: (p: string) => p.startsWith('/app/transactions') },
  { href: '/app/notifications', label: 'Alerts', icon: Bell, match: (p: string) => p.startsWith('/app/notifications') },
  { href: '/app/profile', label: 'Profile', icon: User, match: (p: string) => p.startsWith('/app/profile') || p.startsWith('/app/security') },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-[#0b1324]/95 backdrop-blur lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition ${
                active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate max-w-full">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
