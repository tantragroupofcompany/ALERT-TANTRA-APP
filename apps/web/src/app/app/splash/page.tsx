import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { BRAND } from '@alert-tantra/shared';

export default function SplashScreen() {
  return (
    <div className="min-h-screen bg-[#070d19] flex flex-col items-center justify-center p-6 text-center">
      <div className="h-20 w-20 rounded-3xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shadow-2xl shadow-emerald-950/50">
        <ShieldCheck className="h-10 w-10" aria-hidden="true" />
      </div>
      <h1 className="mt-6 text-3xl font-bold tracking-[0.18em] text-white">{BRAND.name}</h1>
      <p className="mt-2 text-sm text-emerald-400 font-medium">{BRAND.tagline}</p>
      <p className="mt-1 text-xs text-slate-500">Part 1 Foundation • v{BRAND.appVersion}</p>
      <Link
        href="/app/welcome"
        className="mt-10 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
      >
        Continue to Welcome
      </Link>
    </div>
  );
}
