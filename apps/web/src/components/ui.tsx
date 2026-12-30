import Link from 'next/link';
import type { ReactNode } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { BRAND } from '@alert-tantra/shared';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 shadow-sm group-hover:bg-emerald-500/25 transition">
        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-[0.14em] text-white">{BRAND.name}</span>
          <span className="text-[10px] tracking-wide text-emerald-400/90 mt-0.5">
            INDEPENDENT ALERTS
          </span>
        </span>
      )}
    </Link>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'emerald' | 'amber' | 'slate' | 'rose' | 'neutral';
}) {
  const styles = {
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    slate: 'bg-slate-700/50 text-slate-200 border-slate-600/60',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    neutral: 'bg-slate-800/80 text-slate-300 border-slate-700',
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide ${styles}`}
    >
      {label}
    </span>
  );
}

export function SurfaceCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-800/90 bg-[#0f172a]/90 p-5 shadow-lg shadow-black/20 ${className}`}
    >
      {children}
    </div>
  );
}

export function PartOneNoticeBanner({ text }: { text?: string }) {
  return (
    <div
      role="note"
      className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100/90"
    >
      <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold text-amber-300">Part 1 Foundation Notice:</strong>{' '}
        {text ??
          'Live bank, UPI, PSP, and SMS/push integrations are not active yet. Empty and clearly labelled preview states are displayed — never fake live bank transactions.'}
      </p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/50 px-6 py-12 text-center">
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400 leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PrimaryButton({
  children,
  type = 'button',
  className = '',
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}
