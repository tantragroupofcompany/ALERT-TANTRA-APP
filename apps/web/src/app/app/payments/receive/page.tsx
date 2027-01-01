'use client';

import { useState } from 'react';
import { Copy, QrCode, ShieldAlert } from 'lucide-react';
import { parseRupeeStringToPaise } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function ReceiveMoneyPage() {
  const [reqAmount, setReqAmount] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parseRupeeStringToPaise(reqAmount)) {
      setMessage('Enter a valid positive INR amount (e.g., 2.00 or 50.00).');
      return;
    }
    setMessage(
      `Payment request preview prepared for ₹${reqAmount}. Live payment links and receivable UPI collection require an authorized PSP/PG merchant account.`,
    );
  };

  return (
    <CustomerShell
      title="Receive Money & My QR"
      subtitle="Honest provisioning status — never displays a fake receivable UPI QR."
    >
      <div className="mx-auto max-w-xl space-y-5">
        <div id="qr">
          <SurfaceCard>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Customer UPI ID &amp; QR</h2>
              <StatusBadge label="NOT PROVISIONED" tone="amber" />
            </div>
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 px-6 py-10 text-center">
              <QrCode className="h-14 w-14 text-slate-600 mb-3" aria-hidden="true" />
              <p className="text-sm font-semibold text-white">No live UPI ID provisioned yet</p>
              <p className="mt-1.5 max-w-sm text-xs text-slate-400 leading-relaxed">
                To protect customers, ALERT TANTRA never renders a fake QR that looks scannable but cannot receive money. A valid provider-approved UPI QR will appear once PSP onboarding is complete.
              </p>
              <button
                type="button"
                disabled
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-700 px-3.5 py-2 text-xs text-slate-500 cursor-not-allowed"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy UPI ID (Unavailable)
              </button>
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard>
          <h2 className="text-sm font-semibold text-white mb-3">Create Payment Request</h2>
          <form onSubmit={handleRequest} className="space-y-3">
            <input
              type="text"
              inputMode="decimal"
              placeholder="Requested amount (INR), e.g., 10.00"
              value={reqAmount}
              onChange={(e) => setReqAmount(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="text"
              maxLength={120}
              placeholder="Optional note"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <PrimaryButton type="submit" className="w-full min-h-[44px]">
              Preview Payment Request
            </PrimaryButton>
          </form>
          {message && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <span>{message}</span>
            </p>
          )}
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
