import { CorporateShell } from '@/components/CorporateShell';

const STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_CUSTOMER', 'ESCALATED', 'RESOLVED', 'CLOSED'];

export default function CorporateSupportPage() {
  return (
    <CorporateShell
      roleBadge="CUSTOMER SUPPORT"
      title="Customer Support & Complaint Management"
      subtitle="Manage tickets, internal notes, assignments, escalations, and resolutions — zero bank credentials shown."
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <span key={s} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-medium text-slate-700">
            {s.replace(/_/g, ' ')}
          </span>
        ))}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-600">
          Backed by <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET /api/v1/corporate/management/support-tickets</code> and{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">POST /support-tickets/:id/reply</code>.
          Support staff can never view full bank account numbers, passwords, or UPI PINs.
        </p>
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
          No open support tickets loaded yet.
        </div>
      </div>
    </CorporateShell>
  );
}
