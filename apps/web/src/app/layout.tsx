import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ALERT TANTRA — Your Independent Transaction Alert Platform',
  description:
    'Every Transaction. Every Alert. More Awareness. Independent multi-bank transaction notification foundation (Part 1).',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-[#070d19] text-slate-50">{children}</body>
    </html>
  );
}
