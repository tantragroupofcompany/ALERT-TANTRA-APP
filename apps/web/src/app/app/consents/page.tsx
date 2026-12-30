'use client';

import Link from 'next/link';
import { useState } from 'react';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function ConsentManagementPage() {
  const [approved, setApproved] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <CustomerShell
      title="Consent Information & Approval"
      subtitle="Explicit customer authorization — no preselected checkboxes, no hidden consent."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-white">Consent Request Summary</h2>
            <StatusBadge label="PENDING (NEVER PRE-APPROVED)" tone="amber" />
          </div>
          <dl className="space-y-2.5 text-xs">
            {[
              ['Purpose', 'Deliver eligible debit & credit transaction notifications'],
              ['Data Categories', 'Transaction Summary, Debit/Credit Events, Account Metadata'],
              ['Frequency', 'ON_DEMAND (AA does not guarantee real-time push)'],
              ['Validity', '90 days (renewable or revocable at any time)'],
              ['Partner Status', 'Awaiting authorized Account Aggregator / partner'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col border-b border-slate-800/80 pb-2">
                <dt className="text-slate-400">{k}</dt>
                <dd className="text-slate-200 font-medium mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-amber-200/90 leading-relaxed">
            {COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime}
          </p>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            <label className="flex items-start gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={approved}
                onChange={(e) => setApproved(e.target.checked)}
                required
                className="mt-0.5 accent-emerald-500"
              />
              <span>
                I explicitly authorize this consent scope and understand I can revoke it at any time.
              </span>
            </label>
            <div className="flex flex-wrap gap-3">
              <PrimaryButton type="submit" disabled={!approved}>
                Approve Consent (UI Preview)
              </PrimaryButton>
              <Link
                href="/app/consents/history"
                className="inline-flex items-center rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500 transition"
              >
                Consent History & Revoke →
              </Link>
            </div>
          </form>
          {submitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="Consent approval UI validated for POST /api/v1/consents/:id/approve. No live bank consent was transmitted." />
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-base font-semibold text-white mb-3">Consent Lifecycle States</h2>
          <div className="flex flex-wrap gap-2 mb-4">
            {['DRAFT', 'PENDING', 'ACTIVE', 'EXPIRED', 'REVOKED', 'REJECTED', 'FAILED'].map((st) => (
              <StatusBadge
                key={st}
                label={st}
                tone={st === 'ACTIVE' ? 'emerald' : st === 'REVOKED' || st === 'REJECTED' || st === 'FAILED' ? 'rose' : 'amber'}
              />
            ))}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Every state change creates an immutable record in <code className="font-mono text-slate-300">consent_history</code> and{' '}
            <code className="font-mono text-slate-300">consent_events</code>. Renewing increments{' '}
            <code className="font-mono text-slate-300">consent_version</code>; revoking immediately blocks future partner requests.
          </p>
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
