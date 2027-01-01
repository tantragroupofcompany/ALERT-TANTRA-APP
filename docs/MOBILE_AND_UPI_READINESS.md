# ALERT TANTRA — Mobile App, PWA & UPI Payment Readiness

**Date:** 2027-01-01  
**Branch:** `main` · **NO Vercel Deployment**

## 1. Mobile Responsive & PWA Status

- **PWA (Installable Web App):** Implemented inside `apps/web/public/`:
  - `manifest.webmanifest` (`name: ALERT TANTRA`, `start_url: /app/home`, `display: standalone`, `theme_color: #1B3A6B`)
  - `icon.svg` (original ALERT TANTRA shield-bell icon)
  - `sw.js` (caches static offline shell ONLY — **strictly excludes `/api/*`, auth, and financial data**)
  - `offline.html` (honest offline screen)
  - `PwaRegistrar.tsx` (registers service worker & shows Install App prompt when supported)
  - `viewport-fit=cover` + safe-area insets in `MobileBottomNav.tsx` and `MobileHomePage`.
- **Native Android / iOS Apps:** `apps/mobile` remains a TypeScript architecture foundation (`MOBILE_SCREENS`, platform policies). This PWA is **NOT** a native Play Store/App Store binary.
- **Responsive Mobile Fixes:**
  - `globals.css`: `overflow-x: hidden`, `max-width: 100vw`, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`.
  - `CustomerShell.tsx`: `min-w-0`, bottom padding `pb-24` on mobile so content is never covered by the fixed `MobileBottomNav`.

## 2. Mobile-First Routes Added

- `/app/home` — Original ALERT TANTRA mobile home screen (PhonePe/GPay-inspired usability with `#1B3A6B` navy + orange/emerald branding)
- `/app/payments` — Payments Hub
- `/app/payments/send` — Send Money (strict VPA + exact paise validation, preview-only status, zero UPI PIN input)
- `/app/payments/receive` — Receive Money & My QR (honestly marked `NOT PROVISIONED`, never displays a fake receivable QR)
- `/app/payments/scan` — Scan & Pay (browser `getUserMedia` camera + safe `upi://pay` parser rejecting `http:`, `https:`, `javascript:`)
- `/app/payments/history` — Separate UPI/payment history (isolated from bank transaction alerts)
- `/app/payments/methods` — Linked bank accounts, provider status & consent links (zero PIN/password storage)

## 3. UPI & Real Payment Authorization Requirements

> **Important Legal & Technical Distinction:** Merchant payment collection through a Payment Gateway (Razorpay/Cashfree/PhonePe PG) is **NOT** the same as operating a full UPI app or enabling unrestricted person-to-person (P2P) transfers.

- **Direct P2P / TPAP Transfers:** Require NPCI TPAP approval, eligible PSP sponsor bank agreement, certified UPI SDK integration, and regulatory compliance. `liveP2pEnabled: false`, `tpapAuthorized: false`.
- **Merchant Collection / Payment Links / Dynamic QR:** Require authorized merchant onboarding, live credentials, and replacement of stubbed adapter calls in `apps/api/src/payments/payment-providers.ts`.
- **UPI PIN Handling:** ALERT TANTRA never asks for, transmits, or stores UPI PINs, ATM PINs, card PINs, or bank passwords.

## 4. Real-Phone Localhost LAN Access

- **Detected Host LAN IPv4 (Wi-Fi):** `10.59.103.65`
- **Phone URL (same Wi-Fi network):** `http://10.59.103.65:3000/app/home`
- **API URL (LAN-bound `0.0.0.0:4000`):** `http://10.59.103.65:4000/api/v1`
- **CORS:** Local API allows `http://localhost:3000` and `http://10.59.103.65:3000`.
- **Security:** Bound strictly to local private LAN Wi-Fi (`10.59.103.x`); no public internet tunnel created and no firewall globally disabled.
- **Note on Real-Phone Physical Test:** Physical scanning/opening on an actual handset must be performed by the user on the same Wi-Fi network; automated checks verify HTTP 200 reachability on the LAN IP from the host.
- **Camera / Service Worker Note:** Mobile browsers restrict `getUserMedia` camera access and service worker registration to HTTPS or `localhost`. Over plain LAN HTTP (`http://10.59.103.65:3000`), use the built-in safe `upi://pay` manual paste validator fallback.
