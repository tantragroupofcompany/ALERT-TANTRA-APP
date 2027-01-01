import { describe, expect, it } from 'vitest';
import { isValidUpiId, parseUpiQrUri } from './upi';

describe('Shared UPI ID & Safe QR Validation', () => {
  it('validates well-formed UPI VPAs and rejects invalid ones', () => {
    expect(isValidUpiId('merchant@okaxis')).toBe(true);
    expect(isValidUpiId('user.name-1@ybl')).toBe(true);
    expect(isValidUpiId('not-a-vpa')).toBe(false);
    expect(isValidUpiId('.bad@upi')).toBe(false);
    expect(isValidUpiId('bad..vpa@upi')).toBe(false);
  });

  it('safely parses valid upi://pay URIs and rejects arbitrary/malicious URLs', () => {
    const ok = parseUpiQrUri('upi://pay?pa=merchant@okhdfcbank&pn=Alert%20Shop&am=0.50&cu=INR&tn=Test');
    expect(ok.valid).toBe(true);
    expect(ok.payeeAddress).toBe('merchant@okhdfcbank');
    expect(ok.amountPaise).toBe('50');
    expect(ok.payeeName).toBe('Alert Shop');

    expect(parseUpiQrUri('https://phishing.example/pay?pa=a@b').valid).toBe(false);
    expect(parseUpiQrUri('javascript:alert(1)').valid).toBe(false);
    expect(parseUpiQrUri('upi://pay?pa=invalid&am=10').valid).toBe(false);
    expect(parseUpiQrUri('upi://pay?pa=shop@upi&am=-5').valid).toBe(false);
    expect(parseUpiQrUri('upi://pay?pa=shop@upi&am=10&cu=USD').valid).toBe(false);
  });
});
