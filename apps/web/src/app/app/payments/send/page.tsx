'use client';

import { useState } from 'react';
import { ArrowUpRight, Lock, ShieldCheck } from 'lucide-react';
import { UPI_AUTHORIZATION_NOTICE, isValidUpiId, parseRupeeStringToPaise } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function SendMoneyPage() {
  const [upiId, setUpiId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<{ upiId: string; amount: string; note: string } | null>(null);
  const [submittedStatus, setSubmittedStatus] = useState<string | null>(null);

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedStatus(null);
    if (!isValidUpiId(upiId)) {
      setError('Enter a valid receiver UPI ID (for example: name@okaxis).');
      return;
    }
    if (!parseRupeeStringToPaise(amount)) {
      setError('Enter a valid positive INR amount with at most 2 decimals (e.g., 0.50 or 100.00).');
      return;
    }
    setReview({ upiId: upiId.trim().toLowerCase(), amount: amount.trim(), note: note.trim() });
  };

  return (
    <CustomerShell
      title="Send Money"
      subtitle="Initiate payments safely without ever entering your UPI PIN inside ALERT TANTRA."
    >
      <div className="mx-auto max-w-xl space-y-5">
        <SurfaceCard>
          <form onSubmit={handleReview} className="space-y-4">
            <div>
              <label htmlFor="upi-id" className="block text-xs font-medium text-slate-300 mb-1.5">
                Receiver UPI ID
              </label>
              <input
                id="upi-id"
                type="text"
                inputMode="email"
                placeholder="name@bank"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label htmlFor="amount" className="block text-xs font-medium text-slate-300 mb-1.5">
                Amount (INR)
              </label>
              <input
                id="amount"
                type="text"
                inputMode="decimal"
                placeholder="0.50"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label htmlFor="note" className="block text-xs font-medium text-slate-300 mb-1.5">
                Note (optional)
              </label>
              <input
                id="note"
                type="text"
                maxLength={120}
                placeholder="Payment note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                {error}
              </p>
            )}
            <PrimaryButton type="submit" className="w-full min-h-[46px]">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              Review Payment Details
            </PrimaryButton>
          </form>
        </SurfaceCard>

        {review && (
          <SurfaceCard className="border-emerald-500/40">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Confirm Payment</h2>
              <StatusBadge label="CREATED (PREVIEW)" tone="amber" />
            </div>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Receiver UPI ID</dt>
                <dd className="font-mono text-white break-all">{review.upiId}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Amount</dt>
                <dd className="font-semibold text-emerald-300">₹{review.amount}</dd>
              </div>
              {review.note && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-400">Note</dt>
                  <dd className="text-slate-200">{review.note}</dd>
                </div>
              )}
            </dl>
            <button
              type="button"
              onClick={() => setSubmittedStatus('CREATED — No live TPAP/PSP provider is configured or authorized. Zero money was debited.')}
              className="mt-4 w-full min-h-[46px] rounded-xl bg-[#1B3A6B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#152e56]"
            >
              Proceed (Sandbox Validation Only)
            </button>
          </SurfaceCard>
        )}

        {submittedStatus && (
          <div role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100 leading-relaxed">
            <p className="font-semibold text-amber-300 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Status: {submittedStatus}
            </p>
            <p className="mt-1">
              A payment is never marked <strong>SUCCESS</strong> from a client-side redirect. Server-side provider verification is mandatory.
            </p>
          </div>
        )}

        <p className="flex items-start gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-[11px] text-slate-400 leading-relaxed">
          <Lock className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
          <span>{UPI_AUTHORIZATION_NOTICE}</span>
        </p>
      </div>
    </CustomerShell>
  );
}
