import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ALERT_TANTRA_MONTHLY_PLAN,
  SUBSCRIPTION_DISCLOSURES,
  formatPaiseToRupees,
  redactSensitiveData,
  type CancelSubscriptionInput,
  type CreateSubscriptionCheckoutInput,
  type RenewSubscriptionInput,
  type VerifySubscriptionPaymentInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { AuditService } from '../audit/audit.module';
import { PaymentProviderRegistry } from '../payments/payment-providers';

@Injectable()
export class SubscriptionLifecycleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: PaymentProviderRegistry,
    private readonly audit: AuditService,
  ) {}

  private async emitSubscriptionNotification(
    userId: string,
    templateCode: string,
    title: string,
    body: string,
    idempotencyKey: string,
  ): Promise<void> {
    const existing = await this.prisma.notification.findFirst({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (existing) return;

    // Reuses Part 6 Notification table directly (NO duplicate notification system!)
    await this.prisma.notification.create({
      data: {
        userId,
        channel: 'PUSH_FCM',
        category: 'SUBSCRIPTION_ALERT',
        trustLabel: 'SYSTEM_NOTIFICATION',
        deliveryStatus: 'QUEUED',
        idempotencyKey,
        templateCode,
        language: 'en',
        isBankVerified: false,
        title,
        body,
        status: 'QUEUED',
      },
    });
  }

  async getAvailablePlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      orderBy: { pricePaise: 'asc' },
    });
    return {
      plans:
        plans.length > 0
          ? plans
          : [
              {
                ...ALERT_TANTRA_MONTHLY_PLAN,
                maxLinkedBanks: 5,
                isActive: true,
              },
            ],
      paymentProviders: this.providers.getProviderStatuses(),
      billingConfigured: this.providers.isConfigured,
      disclosures: SUBSCRIPTION_DISCLOSURES,
    };
  }

  async createCheckout(userId: string, input: CreateSubscriptionCheckoutInput) {
    const plan = await this.prisma.subscriptionPlan.findUnique({
      where: { code: input.planCode },
    });
    const resolvedPlan = plan ?? {
      id: 'default-monthly',
      code: ALERT_TANTRA_MONTHLY_PLAN.code,
      name: ALERT_TANTRA_MONTHLY_PLAN.name,
      pricePaise: ALERT_TANTRA_MONTHLY_PLAN.pricePaise,
      currency: ALERT_TANTRA_MONTHLY_PLAN.currency,
    };

    const existingActive = await this.prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['ACTIVE', 'PENDING_PAYMENT'] },
      },
    });
    if (existingActive) {
      throw new ConflictException({
        code: 'SUBSCRIPTION_ALREADY_EXISTS',
        message: `You already have a subscription in status ${existingActive.status}.`,
      });
    }

    const now = new Date();
    const idempotencyKey = `sub-${userId}-${randomBytes(6).toString('hex')}`;
    const subscription = await this.prisma.subscription.create({
      data: {
        userId,
        planId: resolvedPlan.id,
        status: 'PENDING_PAYMENT',
        billingType: input.preferRecurringMandate ? 'RECURRING_REQUESTED' : 'MANUAL',
        explicitConsentAt: now,
        auditLogs: {
          create: {
            previousStatus: 'CREATED',
            newStatus: 'PENDING_PAYMENT',
            actorType: 'CUSTOMER',
            actorId: userId,
            reason: `Checkout initiated for ${resolvedPlan.name} (${formatPaiseToRupees(resolvedPlan.pricePaise)}/month).`,
          },
        },
      },
    });

    const order = await this.providers.createOrder({
      subscriptionId: subscription.id,
      amountPaise: resolvedPlan.pricePaise,
      currency: 'INR',
      idempotencyKey,
    });

    if (order.orderRef) {
      await this.prisma.payment.create({
        data: {
          userId,
          subscriptionId: subscription.id,
          amountPaise: resolvedPlan.pricePaise,
          amountDecimal: `${Math.floor(resolvedPlan.pricePaise / 100)}.${(resolvedPlan.pricePaise % 100).toString().padStart(2, '0')}`,
          currency: 'INR',
          gatewayName: order.providerCode,
          gatewayOrderRef: order.orderRef,
          idempotencyKey,
          isTestMode: order.isTestMode,
          status: 'PENDING',
        },
      });
    }

    return {
      subscriptionId: subscription.id,
      status: subscription.status,
      plan: {
        code: resolvedPlan.code,
        name: resolvedPlan.name,
        priceDisplay: formatPaiseToRupees(resolvedPlan.pricePaise),
        currency: 'INR',
      },
      order,
      rbiMandateNotice: SUBSCRIPTION_DISCLOSURES.rbiMandateNotice,
    };
  }

  /**
   * Server-side payment verification ONLY — never trusts frontend success flags.
   */
  async verifyPayment(userId: string, input: VerifySubscriptionPaymentInput) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { id: input.subscriptionId, userId },
      include: { plan: true },
    });
    if (!subscription) {
      throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'Subscription not found.' });
    }

    const sigValid = this.providers.verifyPaymentSignature({
      orderRef: input.orderRef,
      paymentRef: input.paymentRef,
      signature: input.signature,
    });

    if (!sigValid) {
      await this.prisma.subscription.update({
        where: { id: subscription.id },
        data: {
          status: 'PAYMENT_FAILED',
          auditLogs: {
            create: {
              previousStatus: subscription.status,
              newStatus: 'PAYMENT_FAILED',
              actorType: 'SYSTEM',
              reason: 'Invalid payment signature rejected.',
            },
          },
        },
      });
      await this.emitSubscriptionNotification(
        userId,
        'PAYMENT_FAILED',
        'ALERT TANTRA • Payment Failed',
        'Your ₹2.00 subscription payment could not be verified. Your subscription was not activated.',
        `sub-pay-fail:${input.paymentRef}`,
      );
      throw new UnauthorizedException({
        code: 'INVALID_PAYMENT_SIGNATURE',
        message: 'Payment signature verification failed.',
      });
    }

    // Prevent duplicate payment activation
    const existingPay = await this.prisma.payment.findFirst({
      where: { gatewayPaymentRef: input.paymentRef, status: 'SUCCEEDED' },
    });
    if (existingPay) {
      return { activated: false, duplicate: true, message: 'Payment already verified.' };
    }

    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const amountPaise = subscription.plan?.pricePaise ?? ALERT_TANTRA_MONTHLY_PLAN.pricePaise;

    const payment = await this.prisma.payment.updateMany({
      where: { gatewayOrderRef: input.orderRef, userId },
      data: {
        gatewayPaymentRef: input.paymentRef,
        signatureVerified: true,
        status: 'SUCCEEDED',
        verifiedAt: now,
      },
    });

    const updatedSub = await this.prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        nextBillingAt: periodEnd,
        paidThroughAt: periodEnd,
        cancelAtPeriodEnd: false,
        auditLogs: {
          create: {
            previousStatus: subscription.status,
            newStatus: 'ACTIVE',
            actorType: 'SYSTEM',
            reason: 'Activated after verified server-side payment confirmation.',
          },
        },
      },
    });

    const invoiceNumber = `AT-INV-${randomBytes(4).toString('hex').toUpperCase()}`;
    const invoice = await this.prisma.subscriptionInvoice.create({
      data: {
        invoiceNumber,
        subscriptionId: subscription.id,
        amountPaise,
        amountDecimal: `${Math.floor(amountPaise / 100)}.${(amountPaise % 100).toString().padStart(2, '0')}`,
        currency: 'INR',
        status: 'ISSUED',
      },
    });

    // Notify via existing Part 6 notification infrastructure AFTER verification!
    await this.emitSubscriptionNotification(
      userId,
      'SUBSCRIPTION_ACTIVATED',
      'ALERT TANTRA • Subscription Activated',
      `Your ALERT TANTRA Monthly (${formatPaiseToRupees(amountPaise)}) subscription is active until ${periodEnd.toISOString().slice(0, 10)}.`,
      `sub-active:${input.paymentRef}`,
    );

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'SUBSCRIPTION_ACTIVATED',
      resourceType: 'Subscription',
      resourceId: subscription.id,
      outcome: 'SUCCESS',
      metadata: { invoiceNumber, paymentUpdatedCount: payment.count },
    });

    return {
      activated: true,
      subscription: updatedSub,
      invoice,
    };
  }

  async cancelSubscription(userId: string, input: CancelSubscriptionInput) {
    const sub = await this.prisma.subscription.findFirst({
      where: { userId, status: { in: ['ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'PENDING_PAYMENT'] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!sub) {
      throw new NotFoundException({ code: 'SUBSCRIPTION_NOT_FOUND', message: 'No active subscription found.' });
    }

    const now = new Date();
    const updated = await this.prisma.subscription.update({
      where: { id: sub.id },
      data: {
        status: 'CANCELLED',
        cancelAtPeriodEnd: true,
        cancelledAt: now,
        cancellationReason: input.reason ?? 'Cancelled by customer',
        auditLogs: {
          create: {
            previousStatus: sub.status,
            newStatus: 'CANCELLED',
            actorType: 'CUSTOMER',
            actorId: userId,
            reason: input.reason ?? 'Cancelled by customer; paid-through access preserved.',
          },
        },
      },
    });

    if (input.cancelMandate) {
      await this.prisma.paymentMandate.updateMany({
        where: { subscriptionId: sub.id, status: { in: ['PENDING_AUTHORIZATION', 'ACTIVE'] } },
        data: { status: 'CANCELLED', revokedAt: now },
      });
    }

    await this.emitSubscriptionNotification(
      userId,
      'SUBSCRIPTION_CANCELLED',
      'ALERT TANTRA • Subscription Cancelled',
      'Your subscription has been cancelled. Future billing is stopped and your account remains intact.',
      `sub-cancel:${sub.id}`,
    );

    return {
      cancelled: true,
      subscription: updated,
      note: 'Existing customer account and historical data remain preserved.',
    };
  }

  async renewSubscription(userId: string, input: RenewSubscriptionInput) {
    return this.createCheckout(userId, {
      planCode: ALERT_TANTRA_MONTHLY_PLAN.code,
      preferRecurringMandate: input.preferRecurringMandate,
      explicitConsent: input.explicitConsent,
    });
  }

  async expireDueSubscriptions() {
    const now = new Date();
    const due = await this.prisma.subscription.findMany({
      where: { status: 'ACTIVE', currentPeriodEnd: { lt: now } },
      select: { id: true, userId: true },
    });
    for (const item of due) {
      await this.prisma.subscription.update({
        where: { id: item.id },
        data: {
          status: 'EXPIRED',
          auditLogs: {
            create: {
              previousStatus: 'ACTIVE',
              newStatus: 'EXPIRED',
              actorType: 'SYSTEM',
              reason: 'Paid period ended; account data preserved.',
            },
          },
        },
      });
      await this.emitSubscriptionNotification(
        item.userId,
        'SUBSCRIPTION_EXPIRED',
        'ALERT TANTRA • Subscription Expired',
        'Your monthly alert plan has expired. Renew anytime for ₹2/month; your account remains active.',
        `sub-expire:${item.id}`,
      );
    }
    return { expiredCount: due.length };
  }

  async processWebhook(rawPayload: string, signatureHeader: string | undefined, body: Record<string, unknown>) {
    if (!signatureHeader || !this.providers.verifyWebhookSignature(rawPayload, signatureHeader)) {
      throw new UnauthorizedException({
        code: 'INVALID_PAYMENT_WEBHOOK_SIGNATURE',
        message: 'Payment webhook signature verification failed.',
      });
    }

    const externalEventId = String(body.eventId ?? '');
    if (!externalEventId) {
      throw new BadRequestException({ code: 'MISSING_EVENT_ID', message: 'Webhook eventId is required.' });
    }

    const existing = await this.prisma.paymentWebhookEvent.findFirst({
      where: { providerCode: this.providers.providerCode, externalEventId },
    });
    if (existing) {
      throw new ConflictException({ code: 'DUPLICATE_PAYMENT_WEBHOOK', message: 'Webhook already processed.' });
    }

    const saved = await this.prisma.paymentWebhookEvent.create({
      data: {
        providerCode: this.providers.providerCode,
        externalEventId,
        eventType: String(body.eventType ?? 'UNKNOWN'),
        signatureValid: true,
        processed: true,
        redactedPayload: redactSensitiveData(body) as object,
        processedAt: new Date(),
      },
    });
    return { accepted: true, webhookId: saved.id, eventId: externalEventId };
  }
}
