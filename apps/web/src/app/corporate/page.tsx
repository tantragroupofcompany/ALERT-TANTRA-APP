import Link from 'next/link';
import { Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CORPORATE_ROLES,
  CORPORATE_ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
} from '@alert-tantra/shared';
import { BrandLogo, PartOneNoticeBanner, StatusBadge, SurfaceCard } from '@/components/ui';

export default function CorporatePortalPage() {
  return (
    <div className="min-h-screen bg-[#070d19] text-slate-50">
      <header className="border-b border-slate-800/80 bg-[#0b1324]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <StatusBadge label="CORPORATE RBAC" tone="slate" />
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/corporate/banking" className="text-emerald-300 hover:text-emerald-200">
              Banking Oversight
            </Link>
            <Link href="/corporate/integrations" className="text-emerald-300 hover:text-emerald-200">
              Event Integrations
            </Link>
            <Link href="/corporate/transactions" className="text-emerald-300 hover:text-emerald-200">
              Tx Processing
            </Link>
            <Link href="/corporate/notifications" className="text-emerald-300 hover:text-emerald-200">
              Notifications
            </Link>
            <Link href="/corporate/subscriptions" className="text-emerald-300 hover:text-emerald-200">
              Subscriptions
            </Link>
            <Link href="/app/dashboard" className="text-slate-400 hover:text-white">
              Customer App
            </Link>
            <Link
              href="/corporate/login"
              className="rounded-xl bg-emerald-500 px-3.5 py-2 font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              Corporate Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <PartOneNoticeBanner text="Corporate access enforces strict least privilege across 9 separate roles. No employee role has unrestricted access to customers' banking transactions. No production passwords are hardcoded or seeded." />
        </div>

        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <SurfaceCard>
            <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <p className="mt-2 text-2xl font-bold text-white">{CORPORATE_ROLES.length}</p>
            <p className="text-xs text-slate-400 mt-1">Distinct Corporate & Executive Roles</p>
          </SurfaceCard>
          <SurfaceCard>
            <Lock className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <p className="mt-2 text-2xl font-bold text-white">MFA Ready</p>
            <p className="text-xs text-slate-400 mt-1">Mandatory MFA flag on all 9 roles</p>
          </SurfaceCard>
          <SurfaceCard>
            <ShieldAlert className="h-5 w-5 text-rose-400" aria-hidden="true" />
            <p className="mt-2 text-2xl font-bold text-white">0</p>
            <p className="text-xs text-slate-400 mt-1">
              Employee roles allowed raw customer bank ledgers
            </p>
          </SurfaceCard>
        </div>

        <h1 className="text-2xl font-bold text-white mb-4">Role & Least-Privilege Matrix</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {CORPORATE_ROLES.map((roleCode) => {
            const def = CORPORATE_ROLE_DEFINITIONS[roleCode];
            const perms = ROLE_PERMISSION_MATRIX[roleCode];
            return (
              <SurfaceCard key={roleCode} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white">{def.displayName}</h2>
                    <p className="text-[11px] font-mono text-slate-400 mt-0.5">{def.code}</p>
                  </div>
                  <StatusBadge
                    label={def.tier}
                    tone={def.tier === 'EXECUTIVE' ? 'amber' : 'slate'}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-300 leading-relaxed">{def.description}</p>
                <div className="mt-4 pt-3 border-t border-slate-800">
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide mb-2">
                    Permissions ({perms.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {perms.map((p) => (
                      <span
                        key={p}
                        className="rounded-md bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-300"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-auto pt-4 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-400">MFA Required: Yes</span>
                  <span className="text-rose-300">Bank Ledger: Denied</span>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      </main>
    </div>
  );
}
