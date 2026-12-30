import { CustomerShell } from '@/components/CustomerShell';
import { StatusBadge, SurfaceCard } from '@/components/ui';

const DRAFT_PLANS = [
  {
    code: 'BASIC_DRAFT',
    name: 'Basic Alerts (Draft)',
    price: '₹0 / month (Draft)',
    banks: 'Up to 1 linked bank account',
    note: 'Billing inactive in Part 1 foundation.',
  },
  {
    code: 'PLUS_DRAFT',
    name: 'Multi-Bank Plus (Draft)',
    price: '₹49 / month (Planned)',
    banks: 'Up to 5 linked bank accounts',
    note: 'No customers are charged in Part 1.',
  },
];

export default function SubscriptionScreen() {
  return (
    <CustomerShell
      title="Subscription"
      subtitle="Plan overview and billing status. Payment processing is intentionally disabled in Part 1."
    >
      <div className="grid gap-5 md:grid-cols-2">
        {DRAFT_PLANS.map((plan) => (
          <SurfaceCard key={plan.code}>
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-white">{plan.name}</h2>
              <StatusBadge label="DRAFT — INACTIVE" tone="amber" />
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-400">{plan.price}</p>
            <p className="mt-2 text-sm text-slate-300">{plan.banks}</p>
            <p className="mt-4 text-xs text-slate-500">{plan.note}</p>
            <button
              type="button"
              disabled
              className="mt-5 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-500 cursor-not-allowed"
            >
              Checkout Disabled in Part 1
            </button>
          </SurfaceCard>
        ))}
      </div>
    </CustomerShell>
  );
}
