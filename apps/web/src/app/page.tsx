import Link from 'next/link';
import {
  ArrowRight,
  BellRing,
  Building2,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { BRAND, COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#070d19]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo />
          <nav className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <Link href="/about" className="text-slate-300 hover:text-white transition">About</Link>
            <Link href="/services" className="text-slate-300 hover:text-white transition">Services</Link>
            <Link href="/how-it-works" className="text-slate-300 hover:text-white transition">How It Works</Link>
            <Link href="/security-privacy" className="text-slate-300 hover:text-white transition">Security</Link>
            <Link href="/pricing" className="text-slate-300 hover:text-white transition">Pricing</Link>
            <Link href="/contact" className="text-slate-300 hover:text-white transition">Contact</Link>
            <Link href="/app/dashboard" className="text-slate-300 hover:text-white transition">
              Customer App
            </Link>
            <Link href="/corporate/founder" className="text-emerald-300 hover:text-emerald-200 transition">
              Corporate
            </Link>
            <Link
              href="/app/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Open Foundation
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
        <div className="mb-8">
          <PartOneNoticeBanner text="ALERT TANTRA is an independent transaction notification platform — NOT a PhonePe/Google Pay clone. Part 1 delivers the architecture, database schema, security foundation, RBAC model, and UI screens." />
        </div>

        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <StatusBadge label="PART 1 FOUNDATION • v0.1.0" tone="emerald" />
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.08]">
              {BRAND.tagline}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-slate-300 leading-relaxed">
              {BRAND.positioning}. Designed to deliver independent alerts even for small-value
              transactions (like a ₹0.50 debit) when regular bank SMS alerts are unavailable — via{' '}
              <span className="text-white font-medium">authorized</span> bank, UPI, PSP, or approved
              partner integrations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/app/welcome"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
              >
                Launch Customer Screens
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/corporate"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-white hover:border-slate-500 transition"
              >
                View Corporate RBAC Portal
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SurfaceCard className="border-emerald-500/25 bg-gradient-to-br from-[#0f172a] to-[#0b1f29]">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Illustrative Alert Format (Example Only)
                </span>
                <StatusBadge label="DEMO EXAMPLE" tone="amber" />
              </div>
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/70 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                    <BellRing className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">ALERT TANTRA</p>
                    <p className="mt-1 text-sm text-slate-300">
                      ₹0.50 debited from your linked bank account (XXXX-XXXX-0000).
                    </p>
                    <p className="mt-2 text-[11px] text-amber-300/90">
                      Sample format illustration — not a live customer transaction.
                    </p>
                  </div>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </section>

        <section className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Building2,
              title: 'Authorized Partner Architecture',
              body: COMPLIANCE_DISCLOSURES.authorizedIntegrationsOnly,
            },
            {
              icon: ShieldCheck,
              title: 'Consent-First AA Principles',
              body: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime,
            },
            {
              icon: Smartphone,
              title: 'Platform-Honest Mobile Design',
              body: `${COMPLIANCE_DISCLOSURES.androidListenerOptional} ${COMPLIANCE_DISCLOSURES.iosPartnerOnly}`,
            },
            {
              icon: LockKeyhole,
              title: 'Zero Forbidden Secrets',
              body: 'No bank passwords, UPI PINs, ATM PINs, CVVs, or bank OTPs are ever stored. Account numbers are strictly masked.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <SurfaceCard key={title}>
              <Icon className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h2 className="mt-3 text-base font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{body}</p>
            </SurfaceCard>
          ))}
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        {BRAND.name} • {BRAND.organization} • Part 1 Foundation (Live bank integrations not yet
        active)
      </footer>
    </div>
  );
}
