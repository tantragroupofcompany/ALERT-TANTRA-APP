import type { Metadata, Viewport } from 'next';
import { PwaRegistrar } from '@/components/PwaRegistrar';
import './globals.css';

export const metadata: Metadata = {
  title: 'ALERT TANTRA — Your Independent Transaction Alert Platform',
  description:
    'Every Transaction. Every Alert. More Awareness. Independent multi-bank transaction alerts, mobile PWA experience, and UPI payment readiness.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'ALERT TANTRA',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#1B3A6B',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased bg-[#070d19] text-slate-50 overflow-x-hidden">
        {children}
        <PwaRegistrar />
      </body>
    </html>
  );
}
