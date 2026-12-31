import { CorporateShell } from '@/components/CorporateShell';

const DEPARTMENTS = [
  ['Finance', 'Payment reports, subscription revenue, refund reports & reconciliation.'],
  ['Operations', 'Integration monitoring, transaction processing status & incidents.'],
  ['Customer Support', 'Support tickets, account status & complaint escalation (masked only).'],
  ['Security', 'Security alerts, login activity, audit logs & suspicious access reports.'],
  ['Compliance', 'Consent records, data access audit, privacy requests & compliance reports.'],
];

export default function CorporateStaffDashboard() {
  return (
    <CorporateShell
      roleBadge="CORPORATE STAFF"
      title="Corporate Staff Workspace"
      subtitle="Department-specific workspace — employees only access modules authorized by their assigned RBAC role."
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DEPARTMENTS.map(([dept, desc]) => (
          <div key={dept} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="text-[11px] font-semibold uppercase text-orange-600">Department</span>
            <h2 className="mt-1 text-base font-bold text-[#1B3A6B]">{dept}</h2>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </CorporateShell>
  );
}
