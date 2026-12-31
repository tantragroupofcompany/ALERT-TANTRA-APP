import { CorporateShell } from '@/components/CorporateShell';

export default function ChairmanDashboard() {
  return (
    <CorporateShell
      roleBadge="CHAIRMAN"
      title="Chairman Governance Dashboard"
      subtitle="Board-level company overview, strategic analytics, compliance summaries, and read-only audit oversight."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Company Performance', 'Foundation Stage', 'Parts 1–8 architecture complete'],
          ['Revenue & Yearly Growth', '₹0.00', 'No live customer billing active'],
          ['Compliance & Risk Summary', '0 Live Banks', 'Zero unverified bank claims made'],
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
