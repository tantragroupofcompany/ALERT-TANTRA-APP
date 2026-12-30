import { History } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, SurfaceCard } from '@/components/ui';

export default function LoginHistoryScreen() {
  return (
    <CustomerShell
      title="Login History"
      subtitle="Audit trail of recent successful and failed login attempts, new-device flags, and masked IP records."
    >
      <SurfaceCard>
        <EmptyState
          icon={<History className="h-8 w-8" aria-hidden="true" />}
          title="No login activity loaded"
          description="Backed by GET /api/v1/customer/login-history with masked IP addresses, login method (OTP/PASSWORD), and new-device detection."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
