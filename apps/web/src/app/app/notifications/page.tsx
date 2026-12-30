import { Bell } from 'lucide-react';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { EmptyState, StatusBadge, SurfaceCard } from '@/components/ui';

export default function NotificationsScreen() {
  return (
    <CustomerShell
      title="Notifications"
      subtitle="Multi-channel alert log (FCM, APNs, Email, SMS fallback) with delivery attempt auditability."
    >
      <SurfaceCard className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-white">Alert Source Policy</h2>
          <StatusBadge label="STRICT LABELLING" tone="emerald" />
        </div>
        <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-5">
          <li>Partner bank / PSP verified alerts are marked as <strong>Bank Verified</strong>.</li>
          <li>{COMPLIANCE_DISCLOSURES.androidListenerOptional}</li>
          <li>{COMPLIANCE_DISCLOSURES.iosPartnerOnly}</li>
        </ul>
      </SurfaceCard>

      <SurfaceCard>
        <EmptyState
          icon={<Bell className="h-8 w-8" aria-hidden="true" />}
          title="No notifications delivered yet"
          description="Push notification providers (FCM / APNs) are prepared as interfaces in Part 1 and will be activated in the notification delivery phase."
        />
      </SurfaceCard>
    </CustomerShell>
  );
}
