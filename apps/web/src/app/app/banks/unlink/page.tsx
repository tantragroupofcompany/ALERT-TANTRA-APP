'use client';

import { useState } from 'react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, SurfaceCard } from '@/components/ui';

export default function UnlinkBankAccountPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <CustomerShell
      title="Unlink Bank Account"
      subtitle="Confirm account removal. Associated pending or active consents are revoked automatically."
    >
      <SurfaceCard className="max-w-lg border-rose-500/30">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
        >
          <p className="text-xs text-slate-300 leading-relaxed">
            Unlinking stops future transaction alert requests for the selected account. Immutable
            consent and audit history remain preserved for compliance.
          </p>
          <div>
            <label htmlFor="unlink-reason" className="block text-xs font-medium text-slate-300 mb-1">
              Reason (Optional)
            </label>
            <textarea
              id="unlink-reason"
              rows={3}
              placeholder="Optional reason for unlinking..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
            />
          </div>
          <label className="flex items-start gap-2.5 text-xs text-slate-300">
            <input type="checkbox" required className="mt-0.5 accent-rose-500" />
            <span>I confirm I want to unlink this bank account and revoke associated consents.</span>
          </label>
          <button
            type="submit"
            className="w-full rounded-xl bg-rose-500/90 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
          >
            Confirm Unlink (UI Preview)
          </button>
          {submitted && (
            <PartOneNoticeBanner text="Unlink confirmation validated for DELETE /api/v1/bank-accounts/:id." />
          )}
        </form>
      </SurfaceCard>
    </CustomerShell>
  );
}
