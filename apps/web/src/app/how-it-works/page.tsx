import { PublicSiteLayout } from '@/components/PublicSiteLayout';

const STEPS = [
  ['1. Register & Verify', 'Sign up with your Indian mobile number (+91) and OTP verification.'],
  ['2. Choose Supported Bank', 'Browse our transparent Bank Directory showing live integration readiness.'],
  ['3. Grant Explicit Consent', 'Authorize an approved integration partner — zero bank passwords or UPI PINs requested.'],
  ['4. Receive Independent Alerts', 'Validated transaction events emit clear, masked ALERT TANTRA notifications.'],
];

export default function HowItWorksPage() {
  return (
    <PublicSiteLayout
      title="How It Works"
      subtitle="Simple, consent-based flow powered strictly by authorized integrations."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-orange-600">{title}</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </PublicSiteLayout>
  );
}
