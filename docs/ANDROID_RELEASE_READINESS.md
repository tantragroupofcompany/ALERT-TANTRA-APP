# ALERT TANTRA — Android Release Readiness (Part 10)

**Status:** **NOT READY FOR GOOGLE PLAY RELEASE** (TypeScript architecture foundation only; no native Android Gradle project exists yet).

## Environment & Tooling Audit

- `apps/mobile` (`@alert-tantra/mobile`): Pure TypeScript package (`src/index.ts`, `package.json`, `tsconfig.json`, `eslint.config.mjs`). Exports `MOBILE_SCREENS` (22 screens), `PLATFORM_ALERT_POLICY`, `MOBILE_SECURITY_POLICY`, and `MOBILE_APP_META`.
- **Missing native project:** No `android/` directory, `build.gradle`, `AndroidManifest.xml`, icons, splash drawables, ProGuard/R8 rules, or keystore config exist in the repository.
- **Local build tooling:** `gradle`, `javac`, and `adb` are **NOT installed** on this Windows host. No APK/AAB build could be run.

## Pre-Release Checklist (Required Before Play Store Submission)

1. Initialize React Native / Expo native Android project inside `apps/mobile` (do **not** create a duplicate repo).
2. Set `applicationId` (e.g., `com.alerttantra.app` after trademark/domain confirmation) and display name `ALERT TANTRA`.
3. Add launcher icons and native splash screen matching the `#1B3A6B` navy / orange brand palette.
4. Implement UI screens for all 22 `MOBILE_SCREENS` connected to `/api/v1` over HTTPS with certificate/TLS verification.
5. Configure Android notification channel `ALERT_TANTRA_TRANSACTIONS`, `POST_NOTIFICATIONS` permission (Android 13+), Firebase `google-services.json` (kept out of Git), and FCM token registration/rotation.
6. Ensure any future optional Notification Listener permission is opt-in, discloses source clearly (`APP_NOTIFICATION_DERIVED`), and passes Google Play sensitive-permission policy review.
7. Enable R8/ProGuard minification, release signing via CI/KMS secret store (**never commit `.jks`/`.keystore` or passwords**), and Play App Signing.
8. Link live Privacy Policy (`/privacy-policy`), Terms (`/terms`), and in-app Account Deletion flow.
9. Complete Google Play Data Safety declaration, Financial Features declaration, and test on real Android devices before submission.
