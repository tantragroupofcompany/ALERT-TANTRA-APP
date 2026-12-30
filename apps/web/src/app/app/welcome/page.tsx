import Link from 'next/link';
import { ArrowRight, BellRing, Lock, ShieldCheck } from 'lucide-react';
import { BRAND, COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { BrandLogo, PartOneNoticeBanner, SurfaceCard } from '@/components/ui';

export default function WelcomeScreen() {
  return (
    <div className="min-h-screen bg-[#070d19] flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>
        <SurfaceCard className="p-7">
          <h1 className="text-2xl font-bold text-white">{BRAND.positioning}</h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Receive independent transaction notifications when supported bank, UPI, PSP, or approved
            partner integrations are authorized — even when standard bank SMS alerts do not arrive.
          </p>
          <div className="mt-6 space-y-3">
            {[
              { icon: BellRing, text: 'Focused purely on alerts — not a UPI payment wallet.' },
              { icon: ShieldCheck, text: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime },
              { icon: Lock, text: 'Zero bank passwords, UPI PINs, or ATM PINs stored.' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-start gap-3 text-xs text-slate-300">
                <Icon className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{text}</span>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <PartOneNoticeBanner />
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link
              href="/app/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Create Account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/app/login"
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:border-slate-500 transition"
            >
              Log In
            </Link>
          </div>
          <div className="mt-4 text-center">
            <Link href="/app/dashboard" className="text-xs text-slate-400 hover:text-emerald-300">
              Preview Empty Customer Dashboard →
            </Link>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
