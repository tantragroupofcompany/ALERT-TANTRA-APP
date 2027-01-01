import { PublicSiteLayout } from '@/components/PublicSiteLayout';

export default function PrivacyPolicyPage() {
  return (
    <PublicSiteLayout
      title="Privacy Policy"
      subtitle="Draft policy aligned with data-minimization principles & India's DPDP Act framework. Pending qualified legal review prior to commercial launch."
    >
      <div className="space-y-5 max-w-4xl">
        {[
          ['1. Data Collected', 'Full name, verified mobile number, optional email, preferred language, device metadata (hashed fingerprints/tokens), explicit consent records, and masked bank references when authorized integrations exist.'],
          ['2. Data Never Collected', 'Internet banking passwords, UPI PINs, ATM PINs, card CVVs, bank OTPs, or raw card credentials.'],
          ['3. Purpose & Usage', 'Account authentication, authorized transaction alert delivery, fraud/security monitoring, customer support, and subscription billing when enabled.'],
          ['4. Consent Withdrawal & Requests', 'Customers may withdraw bank consents (/app/consents), revoke devices/sessions, request data export/correction, or request account deletion (/app/account-deletion).'],
          ['5. Legal Review Notice', 'Full compliance with the Digital Personal Data Protection Act and applicable Rules requires qualified legal counsel review before production launch.'],
        ].map(([h, p]) => (
          <div key={h} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#1B3A6B]">{h}</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{p}</p>
          </div>
        ))}
      </div>
    </PublicSiteLayout>
  );
}
