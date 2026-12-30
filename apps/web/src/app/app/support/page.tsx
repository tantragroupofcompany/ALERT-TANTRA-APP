'use client';

import { useState } from 'react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function HelpSupportScreen() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <CustomerShell
      title="Help & Support"
      subtitle="Submit a support ticket with masked account metadata. Support staff cannot view bank ledgers."
    >
      <SurfaceCard className="max-w-xl">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <div>
            <label htmlFor="sup-cat" className="block text-xs font-medium text-slate-300 mb-1">
              Category
            </label>
            <select
              id="sup-cat"
              defaultValue="GENERAL"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              <option value="ACCOUNT_ACCESS">Account Access</option>
              <option value="BANK_LINKING">Bank Linking</option>
              <option value="ALERT_DELIVERY">Alert Delivery</option>
              <option value="PRIVACY_CONSENT">Privacy & Consent</option>
              <option value="SECURITY_CONCERN">Security Concern</option>
              <option value="SUBSCRIPTION_BILLING">Subscription & Billing</option>
              <option value="GENERAL">General</option>
            </select>
          </div>
          <div>
            <label htmlFor="sup-sub" className="block text-xs font-medium text-slate-300 mb-1">
              Subject
            </label>
            <input
              id="sup-sub"
              type="text"
              required
              minLength={5}
              placeholder="Brief summary of your question"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="sup-desc" className="block text-xs font-medium text-slate-300 mb-1">
              Description (Do NOT include OTPs, PINs, or full account numbers)
            </label>
            <textarea
              id="sup-desc"
              rows={4}
              required
              minLength={10}
              placeholder="Describe how we can help..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <PrimaryButton type="submit">Submit Support Ticket (UI Preview)</PrimaryButton>
          {submitted && (
            <PartOneNoticeBanner text="Ticket validated. Connect authenticated session in Part 2 to submit via POST /api/v1/support/tickets." />
          )}
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
