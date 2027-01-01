import { PublicSiteLayout } from '@/components/PublicSiteLayout';

export default function TermsPage() {
  return (
    <PublicSiteLayout
      title="Terms & Conditions"
      subtitle="Draft Terms of Service for ALERT TANTRA (Tantra Group of Industries). Pending legal review before commercial launch."
    >
      <div className="space-y-5 max-w-4xl">
        {[
          ['1. Platform Scope', 'ALERT TANTRA is an independent transaction notification platform — not a bank, NBFC, UPI app, or licensed Account Aggregator.'],
          ['2. Authorized Sources Only', 'Alerts depend on authorized bank, UPI/PSP, or approved partner integrations. Real-time universal bank coverage is not guaranteed.'],
          ['3. Subscription Terms', 'ALERT TANTRA Monthly is priced at ₹2/month (INR). Live billing applies only when authorized payment gateways are active and customer consent is given.'],
          ['4. Account Closure & Retention', 'Customers may request account deletion anytime; records required by applicable law remain in restricted archives.'],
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
