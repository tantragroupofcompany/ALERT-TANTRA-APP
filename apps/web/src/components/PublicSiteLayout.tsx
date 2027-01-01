import Link from 'next/link';
import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { BRAND } from '@alert-tantra/shared';

const PUBLIC_NAV = [
  ['Home', '/'],
  ['About Us', '/about'],
  ['Services', '/services'],
  ['How It Works', '/how-it-works'],
  ['Security & Privacy', '/security-privacy'],
  ['Pricing', '/pricing'],
  ['Contact', '/contact'],
] as const;

export function PublicSiteLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B3A6B] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-[0.14em] text-[#1B3A6B]">
                {BRAND.name}
              </span>
              <span className="text-[10px] font-medium text-orange-600 mt-0.5">
                {BRAND.organization}
              </span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            {PUBLIC_NAV.map(([label, href]) => (
              <Link key={href} href={href} className="hover:text-[#1B3A6B] transition">
                {label}
              </Link>
            ))}
            <Link
              href="/app/login"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-800 hover:border-[#1B3A6B]"
            >
              Customer Login
            </Link>
            <Link
              href="/corporate/login"
              className="rounded-lg bg-[#1B3A6B] px-3 py-1.5 text-white hover:bg-[#152e56]"
            >
              Corporate Login
            </Link>
          </nav>
        </div>
      </header>

      <section className="bg-[#1B3A6B] text-white py-12 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-200 leading-relaxed">{subtitle}</p>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-8 px-4 text-center text-xs text-slate-500">
        <div>
          {BRAND.name} • {BRAND.organization} • {BRAND.positioning}. No unsupported bank coverage
          claimed.
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-slate-600">
          <Link href="/privacy-policy" className="hover:text-[#1B3A6B] underline-offset-2 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-[#1B3A6B] underline-offset-2 hover:underline">
            Terms &amp; Conditions
          </Link>
          <Link href="/security-privacy" className="hover:text-[#1B3A6B] underline-offset-2 hover:underline">
            Security &amp; Privacy
          </Link>
          <Link href="/contact" className="hover:text-[#1B3A6B] underline-offset-2 hover:underline">
            Contact &amp; Grievance
          </Link>
        </div>
      </footer>
    </div>
  );
}
