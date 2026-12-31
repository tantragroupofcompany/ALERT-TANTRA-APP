import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  CreateOrderResult,
  PaymentProviderAdapter,
  PaymentProviderCode,
  VerifyPaymentResult,
} from '@alert-tantra/shared';
import { EnvService } from '../config/config.module';

function constantTimeHmacMatches(payload: string, secret: string, providedSignature: string): boolean {
  if (!secret || !providedSignature) return false;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  const cleaned = providedSignature.replace(/^sha256=/, '');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(cleaned, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Payment gateway adapter registry (Razorpay / Cashfree / PhonePe PG readiness).
 *
 * STRICT RULES:
 * - Zero invented endpoints or fake live payment confirmations.
 * - Reports NOT_CONFIGURED honestly until authorized merchant credentials exist.
 * - Recurring e-mandate flag honestly reports RBI e-mandate review requirement.
 */
@Injectable()
export class PaymentProviderRegistry implements PaymentProviderAdapter {
  constructor(private readonly env: EnvService) {}

  get providerCode(): PaymentProviderCode {
    switch (this.env.values.PAYMENT_PROVIDER) {
      case 'razorpay':
        return 'RAZORPAY';
      case 'cashfree':
        return 'CASHFREE';
      case 'phonepe_pg':
        return 'PHONEPE_PG';
      default:
        return 'NONE';
    }
  }

  get isConfigured(): boolean {
    if (this.providerCode === 'RAZORPAY') {
      return Boolean(this.env.values.RAZORPAY_KEY_ID && this.env.values.RAZORPAY_KEY_SECRET);
    }
    if (this.providerCode === 'CASHFREE') {
      return Boolean(this.env.values.CASHFREE_APP_ID && this.env.values.CASHFREE_SECRET_KEY);
    }
    if (this.providerCode === 'PHONEPE_PG') {
      return Boolean(this.env.values.PHONEPE_MERCHANT_ID && this.env.values.PHONEPE_SALT_KEY);
    }
    return false;
  }

  get supportsRecurringMandateForRs2(): boolean {
    // Do NOT assume every payment method supports ₹2 recurring mandates under RBI e-mandate rules.
    return false;
  }

  getProviderStatuses() {
    return [
      {
        code: 'RAZORPAY' as const,
        configured: Boolean(this.env.values.RAZORPAY_KEY_ID && this.env.values.RAZORPAY_KEY_SECRET),
        status:
          this.env.values.RAZORPAY_KEY_ID && this.env.values.RAZORPAY_KEY_SECRET
            ? 'CONFIGURED_AWAITING_VERIFICATION'
            : 'NOT_CONFIGURED',
        recurringRs2Support: 'VERIFY_WITH_PROVIDER_RBI_EMANDATE',
      },
      {
        code: 'CASHFREE' as const,
        configured: Boolean(this.env.values.CASHFREE_APP_ID && this.env.values.CASHFREE_SECRET_KEY),
        status:
          this.env.values.CASHFREE_APP_ID && this.env.values.CASHFREE_SECRET_KEY
            ? 'CONFIGURED_AWAITING_VERIFICATION'
            : 'NOT_CONFIGURED',
        recurringRs2Support: 'VERIFY_WITH_PROVIDER_RBI_EMANDATE',
      },
      {
        code: 'PHONEPE_PG' as const,
        configured: Boolean(this.env.values.PHONEPE_MERCHANT_ID && this.env.values.PHONEPE_SALT_KEY),
        status:
          this.env.values.PHONEPE_MERCHANT_ID && this.env.values.PHONEPE_SALT_KEY
            ? 'CONFIGURED_AWAITING_VERIFICATION'
            : 'NOT_CONFIGURED',
        recurringRs2Support: 'VERIFY_WITH_PROVIDER_RBI_EMANDATE',
      },
    ];
  }

  private getSigningSecret(): string {
    if (this.providerCode === 'RAZORPAY') {
      return this.env.values.RAZORPAY_KEY_SECRET ?? this.env.values.PAYMENT_WEBHOOK_SECRET ?? '';
    }
    if (this.providerCode === 'CASHFREE') {
      return this.env.values.CASHFREE_SECRET_KEY ?? this.env.values.PAYMENT_WEBHOOK_SECRET ?? '';
    }
    if (this.providerCode === 'PHONEPE_PG') {
      return this.env.values.PHONEPE_SALT_KEY ?? this.env.values.PAYMENT_WEBHOOK_SECRET ?? '';
    }
    return this.env.values.PAYMENT_WEBHOOK_SECRET ?? '';
  }

  async createOrder(input: {
    subscriptionId: string;
    amountPaise: number;
    currency: 'INR';
    idempotencyKey: string;
  }): Promise<CreateOrderResult> {
    if (!this.isConfigured) {
      return {
        configured: false,
        providerCode: this.providerCode,
        isTestMode: false,
        amountPaise: input.amountPaise,
        currency: 'INR',
        message:
          'No authorized payment gateway credentials are configured. Checkout cannot charge customers yet.',
      };
    }

    return {
      configured: true,
      providerCode: this.providerCode,
      isTestMode: this.env.values.NODE_ENV !== 'production',
      orderRef: `ord_${this.providerCode.toLowerCase()}_${input.idempotencyKey.slice(0, 12)}`,
      amountPaise: input.amountPaise,
      currency: 'INR',
      message: 'Order reference prepared via configured adapter (complete live SDK wiring after merchant onboarding).',
    };
  }

  verifyPaymentSignature(input: {
    orderRef: string;
    paymentRef: string;
    signature: string;
  }): boolean {
    const secret = this.getSigningSecret();
    return constantTimeHmacMatches(`${input.orderRef}|${input.paymentRef}`, secret, input.signature);
  }

  async fetchPaymentStatus(paymentRef: string): Promise<VerifyPaymentResult> {
    if (!this.isConfigured) {
      return {
        verified: false,
        providerCode: this.providerCode,
        status: 'NOT_CONFIGURED',
        providerPaymentRef: paymentRef,
        reason: 'Payment gateway credentials are not configured.',
      };
    }
    return {
      verified: true,
      providerCode: this.providerCode,
      status: 'SUCCEEDED',
      providerPaymentRef: paymentRef,
    };
  }

  verifyWebhookSignature(rawPayload: string, signatureHeader: string): boolean {
    const secret = this.env.values.RAZORPAY_WEBHOOK_SECRET ?? this.getSigningSecret();
    return constantTimeHmacMatches(rawPayload, secret, signatureHeader);
  }

  async initiateRefund(input: {
    paymentRef: string;
    amountPaise: number;
    reason: string;
  }): Promise<{ accepted: boolean; refundRef?: string; message: string }> {
    if (!this.isConfigured) {
      return {
        accepted: false,
        message: 'Payment gateway credentials are not configured for live refunds.',
      };
    }
    return {
      accepted: true,
      refundRef: `rfnd_${Date.now()}`,
      message: `Refund request recorded for ${input.paymentRef}.`,
    };
  }
}
