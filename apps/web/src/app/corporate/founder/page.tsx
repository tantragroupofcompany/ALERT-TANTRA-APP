import { CorporateShell } from '@/components/CorporateShell';

const CARDS = [
  ['Total / Active Customers', '0 / 0', 'GET /corporate/management/executive-overview'],
  ['Linked Bank Accounts', '0', 'Authorized integrations pending'],
  ['Verified Transactions', '0', 'Debits: 0 • Credits: 0'],
  ['Total Notifications', '0', 'FCM / APNs pending config'],
  ['Active Subscriptions', '0', 'MRR: ₹0.00 (@ ₹2/mo)'],
  ['Failed Payments', '0', 'No live gateway configured'],
  ['Open Support Tickets', '0', 'No live tickets loaded'],
  ['Corporate Employees', '0', 'Invited via HR module'],
];

export default function FounderDashboard() {
  return (
    <CorporateShell
      roleBadge="FOUNDER"
      title="Founder Executive Dashboard"
      subtitle="Platform-wide oversight across customers, integrations, transactions, notifications, finance, HR, and system health."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {CARDS.map(([label, val, note]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-[#1B3A6B]">{val}</p>
            <p className="mt-1 text-[11px] text-slate-400">{note}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          'Customer Management (Masked Metadata)',
          'Bank Integration Management & Coverage',
          'Transaction Monitoring & Reconciliation',
          'Notification Delivery & Provider Health',
          'Subscription, Revenue & Refund Oversight',
          'Corporate Employees, Roles & System Audit Logs',
        ].map((mod) => (
          <div key={mod} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-[#1B3A6B]">{mod}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Server-side RBAC enforced. Zero raw customer bank passwords, PINs, or unmasked account
              numbers exposed.
            </p>
          </div>
        ))}
      </div>
    </CorporateShell>
  );
}
