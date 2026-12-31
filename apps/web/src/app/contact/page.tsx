import { PublicSiteLayout } from '@/components/PublicSiteLayout';
import { BRAND } from '@alert-tantra/shared';

export default function ContactPage() {
  return (
    <PublicSiteLayout
      title="Contact Us"
      subtitle="Reach the ALERT TANTRA support, compliance, and partner onboarding teams."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">Support & Inquiries</h2>
          <p className="mt-2 text-sm text-slate-600">
            Organization: <strong>{BRAND.organization}</strong>
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Email: <strong>{BRAND.supportEmail}</strong>
          </p>
          <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
            Never share OTPs, UPI PINs, ATM PINs, passwords, or full bank account numbers by email
            or support tickets.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">Authorized Partner Onboarding</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Banks, UPI PSPs, payment gateways, and eligible Account Aggregator ecosystem partners
            may contact us to initiate technical documentation, legal review, and sandbox access.
          </p>
        </div>
      </div>
    </PublicSiteLayout>
  );
}
