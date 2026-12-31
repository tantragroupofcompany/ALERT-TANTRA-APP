import { CorporateShell } from '@/components/CorporateShell';

export default function CeoMdDashboard() {
  return (
    <CorporateShell
      roleBadge="CEO & MD"
      title="CEO & MD Executive Dashboard"
      subtitle="Business growth, customer & subscription operations, partner performance, department reports, and compliance oversight."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Customer Growth', '0', 'Connect PostgreSQL for live series'],
          ['Subscription Growth', '0', 'ALERT TANTRA Monthly (₹2/mo)'],
          ['Monthly Revenue', '₹0.00', 'Excludes test-mode payments'],
          ['Partner Performance', 'Not Live', 'Awaiting authorized agreements'],
        ].map(([label, val, note]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-[#1B3A6B]">{val}</p>
            <p className="mt-1 text-[11px] text-slate-400">{note}</p>
          </div>
        ))}
      </div>
    </CorporateShell>
  );
}
