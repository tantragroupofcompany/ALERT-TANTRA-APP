import Link from 'next/link';
import { History, Lock, MonitorSmartphone, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function SecurityCenterScreen() {
  return (
    <CustomerShell
      title="Security Center"
      subtitle="Manage password, OS biometric preference, additional verification, devices, active sessions, and login activity."
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <Smartphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Trusted Devices
            </span>
            <StatusBadge label="API READY" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Register devices, detect new-device logins, and revoke device sessions instantly.
          </p>
          <Link href="/app/devices" className="text-xs font-semibold text-emerald-400 hover:underline">
            Manage Devices →
          </Link>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <MonitorSmartphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Active Sessions
            </span>
            <StatusBadge label="ROTATION" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Review active sessions and log out from a selected device or all other devices.
          </p>
          <Link href="/app/sessions" className="text-xs font-semibold text-emerald-400 hover:underline">
            View Sessions →
          </Link>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <History className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Login History
            </span>
            <StatusBadge label="AUDITED" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Inspect recent successful and failed login attempts and new-device alerts.
          </p>
          <Link href="/app/login-history" className="text-xs font-semibold text-emerald-400 hover:underline">
            Open Login History →
          </Link>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              OS Biometrics & Extra Verification
            </span>
            <StatusBadge label="OS NATIVE" tone="slate" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Biometric unlock uses operating system secure APIs only. ALERT TANTRA{' '}
            <strong>never</strong> stores biometric data on its servers.
          </p>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Password & Recovery
            </span>
            <StatusBadge label="READY" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Changing or resetting your password revokes other active sessions automatically.
          </p>
          <Link href="/app/reset-password" className="text-xs font-semibold text-emerald-400 hover:underline">
            Password Reset Screen →
          </Link>
        </SurfaceCard>

        <SurfaceCard className="border-rose-500/25">
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <Trash2 className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Account Deletion
            </span>
            <StatusBadge label="VERIFIED" tone="rose" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Submit an identity-verified account deletion or privacy data request.
          </p>
          <Link href="/app/account-deletion" className="text-xs font-semibold text-rose-300 hover:underline">
            Manage Deletion & Data →
          </Link>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
