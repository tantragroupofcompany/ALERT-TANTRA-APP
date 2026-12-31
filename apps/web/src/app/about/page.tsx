import { PublicSiteLayout } from '@/components/PublicSiteLayout';

export default function AboutPage() {
  return (
    <PublicSiteLayout
      title="About ALERT TANTRA"
      subtitle="An independent multi-bank transaction notification platform built by Tantra Group of Industries."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">Our Mission</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            ALERT TANTRA is designed to help customers stay informed about eligible debit and credit
            transactions — including small-value payments like ₹0.50 — when standard bank SMS alerts
            are unavailable, through authorized banking and partner integrations.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">What We Are Not</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            ALERT TANTRA is <strong>not</strong> a UPI payment wallet or PhonePe/Google Pay clone,
            and does not claim universal bank coverage or RBI Account Aggregator / FIU license
            status prior to formal authorization.
          </p>
        </div>
      </div>
    </PublicSiteLayout>
  );
}
