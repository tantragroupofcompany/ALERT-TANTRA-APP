import { PublicSiteLayout } from '@/components/PublicSiteLayout';

const SERVICES = [
  ['Independent Transaction Alerts', 'Debit & credit notifications from authorized bank, UPI/PSP, and partner event feeds.'],
  ['Small-Value Coverage Ready', 'Exact minor-unit paise engine prepared for ₹0.10, ₹0.50, ₹1, and higher transactions.'],
  ['Consent-First Architecture', 'Explicit approval, versioning, renewal, and revocation with immutable audit logs.'],
  ['Multi-Channel Delivery', 'Primary push alerts (FCM/APNs) plus optional SMS and email adapters.'],
  ['Device & Session Security', 'Device trust management, refresh-token rotation, and instant remote logout.'],
  ['Executive & Compliance Oversight', 'Strict 9-role RBAC dashboards with masked metadata and zero bank credentials exposed.'],
];

export default function ServicesPage() {
  return (
    <PublicSiteLayout
      title="Our Services"
      subtitle="Modular fintech notification infrastructure built for transparency, security, and awareness."
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#1B3A6B]">{title}</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </PublicSiteLayout>
  );
}
