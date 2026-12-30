import { Smartphone } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function DeviceManagementScreen() {
  return (
    <CustomerShell
      title="Device Management"
      subtitle="Authenticated device registry, push token rotation protection, and instant session revocation on removal."
    >
      <SurfaceCard className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-white">Device Trust Policy</h2>
          <StatusBadge label="AUTH-BOUND" tone="emerald" />
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Devices are never trusted solely by a device identifier. Ownership is verified through
          authenticated sessions, and removing a device revokes its push tokens and active sessions
          via <code className="font-mono text-slate-300">DELETE /api/v1/customer/devices/:id</code>.
        </p>
      </SurfaceCard>
      <SurfaceCard>
        <EmptyState
          icon={<Smartphone className="h-8 w-8" aria-hidden="true" />}
          title="No registered devices loaded"
          description="Sign in against the live API to view registered Android, iOS, and Web devices, detect new-device logins, and revoke untrusted devices."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
