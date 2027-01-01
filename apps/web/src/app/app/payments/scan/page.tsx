'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ShieldCheck } from 'lucide-react';
import { formatPaiseToRupees, parseUpiQrUri, type ParsedUpiQr } from '@alert-tantra/shared';
import { CustomerShell } from '@/components/CustomerShell';
import { PrimaryButton, StatusBadge, SurfaceCard } from '@/components/ui';

export default function ScanAndPayPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualUri, setManualUri] = useState('');
  const [parsed, setParsed] = useState<ParsedUpiQr | null>(null);

  useEffect(() => {
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access requires HTTPS or a supported mobile browser. Use the safe QR payload validator below as an alternative.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch {
      setCameraError('Camera permission denied or unavailable. You can paste a upi://pay QR string below to validate it safely.');
    }
  };

  const handleValidate = (e: React.FormEvent) => {
    e.preventDefault();
    setParsed(parseUpiQrUri(manualUri));
  };

  return (
    <CustomerShell
      title="Scan & Pay"
      subtitle="Camera QR scanner with strict upi://pay validation — arbitrary URLs are blocked."
    >
      <div className="mx-auto max-w-xl space-y-5">
        <SurfaceCard>
          <div className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 aspect-[4/3] flex flex-col items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {!cameraActive && (
              <div className="px-6 text-center">
                <Camera className="mx-auto h-10 w-10 text-slate-500 mb-3" aria-hidden="true" />
                <p className="text-sm font-medium text-slate-200">Ready to scan a UPI QR code</p>
                <p className="mt-1 text-xs text-slate-400">
                  Requires camera permission on HTTPS/localhost. Never executes arbitrary web links.
                </p>
                <PrimaryButton onClick={startCamera} className="mt-4">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Enable Camera
                </PrimaryButton>
              </div>
            )}
          </div>
          {cameraError && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100">
              <CameraOff className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
              <span>{cameraError}</span>
            </p>
          )}
        </SurfaceCard>

        <SurfaceCard>
          <h2 className="text-sm font-semibold text-white mb-2">Safe QR Payload Validator (Fallback)</h2>
          <p className="text-xs text-slate-400 mb-3">
            Paste a standard <code className="text-emerald-300">upi://pay?pa=...</code> string to test safe extraction. Non-UPI URLs (<code className="text-rose-300">https://</code>, <code className="text-rose-300">javascript:</code>) are rejected.
          </p>
          <form onSubmit={handleValidate} className="space-y-3">
            <input
              type="text"
              placeholder="upi://pay?pa=merchant@okaxis&pn=Demo&am=0.50&cu=INR"
              value={manualUri}
              onChange={(e) => setManualUri(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-mono text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <PrimaryButton type="submit" className="w-full min-h-[44px]">
              Validate QR Content
            </PrimaryButton>
          </form>

          {parsed && !parsed.valid && (
            <p role="alert" className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              Rejected: {parsed.reason}
            </p>
          )}

          {parsed && parsed.valid && (
            <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Valid UPI QR Format
                </span>
                <StatusBadge label="CONFIRMATION REQUIRED" tone="amber" />
              </div>
              <p className="text-slate-200">Payee UPI ID: <span className="font-mono text-white">{parsed.payeeAddress}</span></p>
              {parsed.payeeName && <p className="text-slate-200">Name: {parsed.payeeName}</p>}
              {parsed.amountPaise && <p className="text-slate-200">Amount: <strong className="text-emerald-300">{formatPaiseToRupees(BigInt(parsed.amountPaise))}</strong></p>}
              <p className="pt-2 text-[11px] text-amber-200">
                No live TPAP/PSP payment provider is active; handoff is disabled in preview mode. Never trust QR-provided success claims.
              </p>
            </div>
          )}
        </SurfaceCard>
      </div>
    </CustomerShell>
  );
}
