# ALERT TANTRA — iOS Release Readiness (Part 10)

**Status:** **NOT READY FOR APPLE APP STORE RELEASE** (requires macOS/Xcode, native iOS project, Apple Developer account, and APNs credentials).

## Environment & Tooling Audit

- `apps/mobile` (`@alert-tantra/mobile`): Pure TypeScript architecture package (`src/index.ts`). **No native `ios/` Xcode project, `.xcodeproj`/`.xcworkspace`, `Info.plist`, entitlements, or CocoaPods setup exist yet.**
- **Host limitation:** Current machine is Windows; `xcodebuild` is **NOT installed**. iOS native build, signing, simulator, and TestFlight verification require a supported macOS/Xcode environment.

## Product Policy Verified in Code (`apps/mobile/src/index.ts`)

- `PLATFORM_ALERT_POLICY.IOS.supportsAuthorizedPartnerPush`: `true`
- `PLATFORM_ALERT_POLICY.IOS.supportsOptionalNotificationListenerInFuturePhase`: `false` (iOS cannot read other apps' notifications — strictly authorized partner events via APNs).
- `MOBILE_SECURITY_POLICY.biometricStorageOnServerAllowed`: `false` (Keychain + OS-native Face ID / Touch ID only).

## Pre-Release Checklist (Required Before App Store Submission)

1. Generate native iOS project inside `apps/mobile` on macOS (do **not** create a duplicate repo).
2. Configure bundle identifier (e.g., `com.alerttantra.app` after domain/trademark confirmation) and display name `ALERT TANTRA`.
3. Add App Icon set, LaunchScreen storyboard, and Universal Links (`apple-app-site-association`) for deep links.
4. Implement all 22 `MOBILE_SCREENS` against HTTPS `/api/v1` with Keychain token storage.
5. Enroll in Apple Developer Program, create APNs `.p8` key, inject `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID`, `APNS_PRIVATE_KEY` via secret manager (**never commit `.p8`/`.p12`/provisioning profiles**).
6. Test foreground/background APNs push delivery and token rotation on physical iOS devices.
7. Add PrivacyInfo.xcprivacy manifest, App Store Privacy Nutrition Labels, Privacy Policy (`/privacy-policy`), Terms (`/terms`), and in-app Account Deletion (Apple Guideline 5.1.1(v)).
8. Complete TestFlight beta and App Store Review submission only after explicit executive authorization.
