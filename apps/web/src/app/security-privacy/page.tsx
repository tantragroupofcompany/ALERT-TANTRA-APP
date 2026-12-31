import { PublicSiteLayout } from '@/components/PublicSiteLayout';

export default function SecurityPrivacyPage() {
  return (
    <PublicSiteLayout
      title="Security & Privacy"
      subtitle="Zero forbidden banking credentials, strict account masking, and least-privilege access control."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">Never Collected or Stored</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>Internet banking passwords</li>
            <li>UPI PINs or ATM PINs</li>
            <li>Card CVVs or raw card numbers</li>
            <li>Bank transaction OTPs</li>
            <li>Full unmasked bank account numbers</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#1B3A6B]">Protection Controls</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 list-disc pl-5">
            <li>Salted scrypt password hashing & HMAC-hashed OTPs</li>
            <li>Refresh token rotation & replay detection</li>
            <li>Constant-time HMAC webhook signature verification</li>
            <li>Server-side RBAC across all 9 corporate roles</li>
            <li>Identity-verified account deletion & data requests</li>
          </ul>
        </div>
      </div>
    </PublicSiteLayout>
  );
}
