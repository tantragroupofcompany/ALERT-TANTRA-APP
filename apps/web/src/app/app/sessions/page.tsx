import { MonitorSmartphone } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function ActiveSessionsScreen() {
  return (
    <CustomerShell
      title="Active Sessions"
      subtitle="Inspect current and other active sessions with refresh-token rotation and remote logout controls."
    >
      <SurfaceCard className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="text-sm font-semibold text-white">Server-Side Revocation Ready</h2>
          <StatusBadge label="TOKEN ROTATION" tone="emerald" />
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Manage sessions via <code className="font-mono text-slate-300">GET /api/v1/customer/sessions</code>,{' '}
          <code className="font-mono text-slate-300">DELETE /api/v1/customer/sessions/:id</code>, and{' '}
          <code className="font-mono text-slate-300">POST /api/v1/customer/sessions/revoke-others</code>.
        </p>
      </SurfaceCard>
      <SurfaceCard>
        <EmptyState
          icon={<MonitorSmartphone className="h-8 w-8" aria-hidden="true" />}
          title="No active sessions loaded"
          description="Authenticate via POST /api/v1/auth/login or /verify-otp against PostgreSQL to manage active sessions and log out other devices."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
