# ALERT TANTRA — Part 2 Security Implementation

## 1. Controls Added in Part 2
- **Strong Password Policy:** Minimum 12 chars, uppercase, lowercase, digit, special character; hashed with salted `scrypt` + `timingSafeEqual`.
- **Generic Non-Enumerating Errors:** Login, forgot-password, and recovery never reveal whether a mobile number is registered.
- **Biometric Policy:** Preference flag only (`biometric_enabled`). Biometric checks run strictly via OS native APIs (Android BiometricPrompt / iOS Face ID & Touch ID). Zero biometric templates are stored server-side.
- **Session Revocation on Credential Events:** Password change revokes all *other* sessions; password reset revokes *all* sessions; device removal revokes all device-linked sessions.
- **Corporate Access Restrictions Preserved:** Part 1's 9-role least-privilege RBAC remains enforced. Corporate staff cannot read customer passwords, OTPs, tokens, UPI PINs, or bank passwords.
- **Account Deletion & Privacy:** Requires explicit identity verification (`currentPassword` when set), displays retention policy obligations, tracks status in `account_deletion_requests`, and provides `data_requests` for privacy compliance.
