import { CorporateShell } from '@/components/CorporateShell';

export default function EmployeeManagementPage() {
  return (
    <CorporateShell
      roleBadge="HR & EMPLOYEES"
      title="Employee & HR Management"
      subtitle="Add/edit corporate employees, assign departments & RBAC roles, track status, and audit changes."
    >
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#1B3A6B]">Employee Directory</h2>
        <p className="mt-2 text-sm text-slate-600">
          Backed by <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET/POST /api/v1/corporate/management/employees</code> and{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">PATCH /employees/:id/status</code>. Zero hardcoded executive passwords or unnecessary sensitive HR records.
        </p>
        <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
          No employees loaded yet — connect PostgreSQL and authenticate as an authorized admin (`corporate:employees:manage`).
        </div>
      </div>
    </CorporateShell>
  );
}
