import { describe, expect, it } from 'vitest';
import {
  CORPORATE_ROLES,
  CORPORATE_ROLE_DEFINITIONS,
  getEffectivePermissions,
  hasPermission,
  maskAccountNumber,
  maskEmail,
  maskMobileNumber,
  redactSensitiveData,
  registerCustomerSchema,
  strongPasswordSchema,
  verifyOtpSchema,
} from './index';

describe('ALERT TANTRA shared RBAC policies', () => {
  it('defines all 9 required corporate roles distinctly', () => {
    expect(CORPORATE_ROLES).toEqual([
      'FOUNDER',
      'CEO_MD',
      'CHAIRMAN',
      'SUPER_ADMIN',
      'OPERATIONS_ADMIN',
      'FINANCE_ADMIN',
      'TECHNICAL_ADMIN',
      'SECURITY_ADMIN',
      'CUSTOMER_SUPPORT',
    ]);
    for (const role of CORPORATE_ROLES) {
      expect(CORPORATE_ROLE_DEFINITIONS[role].requiresMfa).toBe(true);
      expect(CORPORATE_ROLE_DEFINITIONS[role].canAccessCustomerFinancialData).toBe(false);
    }
  });

  it('enforces least privilege between executive, support, and security roles', () => {
    expect(hasPermission(['CUSTOMER_SUPPORT'], 'security:audit_logs:read')).toBe(false);
    expect(hasPermission(['CUSTOMER_SUPPORT'], 'support:tickets:respond')).toBe(true);
    expect(hasPermission(['FINANCE_ADMIN'], 'corporate:roles:manage')).toBe(false);
    expect(hasPermission(['FOUNDER'], 'corporate:employees:manage')).toBe(false);
    expect(hasPermission(['CEO_MD'], 'finance:refunds:approve')).toBe(true);
    expect(hasPermission(['CHAIRMAN'], 'governance:approvals:write')).toBe(false);
    expect(hasPermission(['SECURITY_ADMIN'], 'security:sessions:revoke')).toBe(true);
    expect(getEffectivePermissions(['FOUNDER', 'SECURITY_ADMIN']).length).toBeGreaterThan(10);
  });
});

describe('masking and redaction helpers', () => {
  it('masks account numbers, mobile numbers, and emails', () => {
    expect(maskAccountNumber('123456789012')).toBe('XXXX-XXXX-9012');
    expect(maskMobileNumber('+919876543210')).toBe('+91 ******3210');
    expect(maskEmail('founder@alerttantra.com')).toBe('fo***@alerttantra.com');
  });

  it('recursively redacts secrets, OTPs, PINs, tokens, and full account numbers', () => {
    const result = redactSensitiveData({
      user: 'demo',
      password: 'secret-password',
      otpCode: '123456',
      upiPin: '4321',
      accountNumber: '12345678901234',
      header: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
      nested: {
        accessToken: 'abc',
        note: 'safe',
      },
    }) as Record<string, unknown>;

    expect(result.password).toBe('[REDACTED]');
    expect(result.otpCode).toBe('[REDACTED]');
    expect(result.upiPin).toBe('[REDACTED]');
    expect(result.accountNumber).toBe('[REDACTED]');
    expect(result.header).toBe('Bearer [REDACTED]');
    expect((result.nested as Record<string, unknown>).accessToken).toBe('[REDACTED]');
    expect((result.nested as Record<string, unknown>).note).toBe('safe');
  });
});

describe('validation schemas', () => {
  it('validates registration payload and normalizes Indian mobile number', () => {
    const parsed = registerCustomerSchema.parse({
      fullName: 'Aarav Sharma',
      mobileNumber: '9876543210',
      email: 'aarav@example.com',
      acceptedTerms: true,
      acceptedAlertDisclosure: true,
    });
    expect(parsed.mobileNumber).toBe('+919876543210');
  });

  it('rejects registration without alert disclosure consent', () => {
    const result = registerCustomerSchema.safeParse({
      fullName: 'Aarav Sharma',
      mobileNumber: '9876543210',
      acceptedTerms: true,
      acceptedAlertDisclosure: false,
    });
    expect(result.success).toBe(false);
  });

  it('validates 6-digit OTP format and strong corporate passwords', () => {
    expect(
      verifyOtpSchema.safeParse({
        mobileNumber: '9876543210',
        purpose: 'LOGIN',
        otpCode: '123456',
      }).success,
    ).toBe(true);
    expect(
      verifyOtpSchema.safeParse({
        mobileNumber: '9876543210',
        purpose: 'LOGIN',
        otpCode: '12ab',
      }).success,
    ).toBe(false);
    expect(strongPasswordSchema.safeParse('WeakPass1!').success).toBe(false);
    expect(strongPasswordSchema.safeParse('Strong#AlertTantra2026').success).toBe(true);
  });
});
