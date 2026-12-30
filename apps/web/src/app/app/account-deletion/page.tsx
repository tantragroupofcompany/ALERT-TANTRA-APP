'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { CustomerShell } from '@/components/CustomerShell';
import { PartOneNoticeBanner, PrimaryButton, SurfaceCard } from '@/components/ui';

export default function AccountDeletionScreen() {
  const [deletionSubmitted, setDeletionSubmitted] = useState(false);
  const [dataReqSubmitted, setDataReqSubmitted] = useState(false);

  return (
    <CustomerShell
      title="Account Deletion & Privacy"
      subtitle="Identity-verified account deletion workflow and privacy data-access request interface."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard className="border-rose-500/30">
          <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm mb-2">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Request Account Deletion
          </div>
          <p className="text-xs text-slate-300 leading-relaxed mb-4">
            Eligible personal data will be deleted or anonymized after identity verification.
            Records required under applicable legal, consent, or audit obligations are retained in
            restricted archives.
          </p>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setDeletionSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="del-reason" className="block text-xs font-medium text-slate-300 mb-1">
                Reason for Deletion
              </label>
              <textarea
                id="del-reason"
                rows={3}
                required
                minLength={5}
                placeholder="Tell us why you want to close your account..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="del-pass" className="block text-xs font-medium text-slate-300 mb-1">
                Verify Password (if set)
              </label>
              <input
                id="del-pass"
                type="password"
                placeholder="Enter current password to confirm identity"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-rose-400 focus:outline-none"
              />
            </div>
            <label className="flex items-start gap-2.5 text-xs text-slate-300">
              <input type="checkbox" required className="mt-0.5 accent-rose-500" />
              <span>
                I understand the consequences of account deletion and applicable legal retention
                requirements.
              </span>
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-500/90 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
            >
              Submit Deletion Request (UI Preview)
            </button>
          </form>
          {deletionSubmitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="Deletion request validated for POST /api/v1/customer/account-deletion. Live identity verification requires an active backend session." />
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-sm font-semibold text-white mb-2">Privacy & Data Requests</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Submit a request for a copy of your account data, consent history, or correction review.
          </p>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setDataReqSubmitted(true);
            }}
          >
            <div>
              <label htmlFor="dr-type" className="block text-xs font-medium text-slate-300 mb-1">
                Request Type
              </label>
              <select
                id="dr-type"
                defaultValue="ACCESS_EXPORT"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="ACCESS_EXPORT">Data Access / Export Copy</option>
                <option value="CONSENT_COPY">Consent History Copy</option>
                <option value="CORRECTION">Data Correction Request</option>
                <option value="ERASURE_INQUIRY">Erasure / Retention Inquiry</option>
              </select>
            </div>
            <div>
              <label htmlFor="dr-details" className="block text-xs font-medium text-slate-300 mb-1">
                Details (Optional)
              </label>
              <textarea
                id="dr-details"
                rows={3}
                placeholder="Any specific details for our privacy team..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <PrimaryButton type="submit" className="w-full">
              Submit Privacy Request (UI Preview)
            </PrimaryButton>
          </form>
          {dataReqSubmitted && (
            <div className="mt-4">
              <PartOneNoticeBanner text="Privacy request validated for POST /api/v1/customer/data-requests." />
            </div>
          )}
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
