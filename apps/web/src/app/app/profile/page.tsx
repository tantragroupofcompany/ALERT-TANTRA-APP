import Link from 'next/link';
import { Edit3, ShieldCheck, Trash2 } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function ProfileScreen() {
  return (
    <CustomerShell
      title="Customer Profile"
      subtitle="Data-minimized account profile, verification badges, and privacy controls."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Account Details</h2>
            <StatusBadge label="SIGN IN REQUIRED" tone="amber" />
          </div>
          <dl className="space-y-3 text-sm">
            {[
              ['Full Name', '—'],
              ['Verified Mobile', '—'],
              ['Email', '—'],
              ['Preferred Language', 'English (India)'],
              ['Country', 'India (+91)'],
              ['Account Status', 'Not loaded (no active session)'],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className="text-xs font-medium text-slate-200">{val}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/app/profile/edit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Profile
            </Link>
            <Link
              href="/app/security"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Security Center
            </Link>
          </div>
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-base font-semibold text-white mb-2">Privacy & Account Control</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            ALERT TANTRA never requests Aadhaar, PAN, or bank credentials during registration or
            profile setup.
          </p>
          <Link
            href="/app/account-deletion"
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Account Deletion & Data Requests
          </Link>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
