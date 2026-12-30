import { Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

export default function SecuritySettingsScreen() {
  return (
    <CustomerShell
      title="Security Settings"
      subtitle="Device trust management, session revocation, consent controls, and privacy guardrails."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <Smartphone className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Active Devices & Sessions
            </div>
            <StatusBadge label="READY" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Customers can register trusted devices and revoke active refresh sessions immediately
            via <code className="font-mono text-slate-300">DELETE /api/v1/users/me/devices/:id</code>{' '}
            and <code className="font-mono text-slate-300">POST /api/v1/auth/logout</code>.
          </p>
        </SurfaceCard>

        <SurfaceCard>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-white font-semibold text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Consent Revocation
            </div>
            <StatusBadge label="AUDIT LOGGED" tone="emerald" />
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Every account consent change creates an immutable entry in{' '}
            <code className="font-mono text-slate-300">consent_history</code>.
          </p>
        </SurfaceCard>

        <SurfaceCard className="md:col-span-2">
          <div className="flex items-center gap-2 text-white font-semibold text-sm mb-2">
            <Lock className="h-4 w-4 text-amber-400" aria-hidden="true" />
            Never Requested By ALERT TANTRA
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            ALERT TANTRA will <strong>never</strong> ask for your bank netbanking password, UPI PIN,
            ATM PIN, CVV, or bank transaction OTP.
          </p>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
