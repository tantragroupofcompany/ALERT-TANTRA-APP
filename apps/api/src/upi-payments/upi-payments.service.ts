import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  UPI_AUTHORIZATION_NOTICE,
  formatPaiseToRupees,
  parseRupeeStringToPaise,
} from '@alert-tantra/shared';
import type { z } from 'zod';
import {
  addBeneficiarySchema,
  createPaymentRequestSchema,
  generatePaymentQrSchema,
  initiateUpiPaymentSchema,
  verifyUpiPaymentSchema,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { AuditService } from '../audit/audit.module';
import { PaymentProviderRegistry } from '../payments/payment-providers';

function paiseToDecimalString(paise: bigint): string {
  const whole = paise / 100n;
  const frac = (paise % 100n).toString().padStart(2, '0');
  return `${whole}.${frac}`;
}

@Injectable()
export class UpiPaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: PaymentProviderRegistry,
    private readonly audit: AuditService,
  ) {}

  getStatus() {
    return {
      providerCode: this.providers.providerCode,
      merchantCollectionConfigured: this.providers.isConfigured,
      liveP2pEnabled: false,
      tpapAuthorized: false,
      upiIdProvisioned: false,
      authorizationNotice: UPI_AUTHORIZATION_NOTICE,
      providers: this.providers.getProviderStatuses(),
    };
  }

  private async emitNotification(input: {
    userId: string;
    idempotencyKey: string;
    templateCode: string;
    title: string;
    body: string;
    category: 'SYSTEM_ALERT' | 'SECURITY_ALERT' | 'SUBSCRIPTION_ALERT' | 'CREDIT_ALERT' | 'DEBIT_ALERT';
  }) {
    const existing = await this.prisma.notification.findFirst({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existing) return existing;
    return this.prisma.notification.create({
      data: {
        userId: input.userId,
        category: input.category,
        channel: 'PUSH_FCM',
        trustLabel: 'SYSTEM_NOTIFICATION',
        deliveryStatus: 'QUEUED',
        status: 'QUEUED',
        language: 'en',
        isBankVerified: false,
        templateCode: input.templateCode,
        title: input.title,
        body: input.body,
        idempotencyKey: input.idempotencyKey,
      },
    });
  }

  async initiateSendPayment(userId: string, body: z.infer<typeof initiateUpiPaymentSchema>) {
    const amountPaise = parseRupeeStringToPaise(body.amount);
    if (!amountPaise) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: 'Payment amount must be a positive INR value with at most 2 decimals.',
      });
    }

    const dup = await this.prisma.upiPayment.findFirst({
      where: { idempotencyKey: body.idempotencyKey },
    });
    if (dup) {
      throw new ConflictException({
        code: 'DUPLICATE_PAYMENT_INITIATION',
        message: 'A payment with this idempotency key already exists.',
      });
    }

    const created = await this.prisma.upiPayment.create({
      data: {
        userId,
        direction: 'SEND',
        counterpartyUpiId: body.receiverUpiId.toLowerCase(),
        counterpartyName: body.receiverName,
        amount: paiseToDecimalString(amountPaise),
        amountPaise,
        currency: 'INR',
        note: body.note,
        status: this.providers.isConfigured ? 'PENDING' : 'CREATED',
        providerCode: this.providers.providerCode,
        idempotencyKey: body.idempotencyKey,
        isSandbox: !this.providers.isConfigured,
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'UPI_PAYMENT_INITIATED',
      resourceType: 'UpiPayment',
      resourceId: created.id,
      outcome: 'SUCCESS',
      metadata: { direction: 'SEND', amountPaise: amountPaise.toString(), providerConfigured: this.providers.isConfigured },
    });

    return {
      paymentId: created.id,
      status: created.status,
      amountDisplay: formatPaiseToRupees(amountPaise),
      providerConfigured: this.providers.isConfigured,
      liveP2pEnabled: false,
      tpapAuthorized: false,
      message: this.providers.isConfigured
        ? 'Payment initiated and awaiting authorized provider checkout & server-side verification.'
        : 'Recorded in local preview mode only (CREATED). No live UPI/TPAP provider is authorized or configured; zero money was moved.',
    };
  }

  async verifyPayment(userId: string, body: z.infer<typeof verifyUpiPaymentSchema>) {
    const payment = await this.prisma.upiPayment.findFirst({
      where: { id: body.paymentId },
    });
    if (!payment) {
      throw new NotFoundException({ code: 'PAYMENT_NOT_FOUND', message: 'Payment not found.' });
    }
    if (payment.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Cannot verify another customer payment.' });
    }
    if (payment.status === 'SUCCESS') {
      return { verified: true, duplicate: true, status: 'SUCCESS', paymentId: payment.id };
    }

    const sigValid = this.providers.verifyPaymentSignature({
      orderRef: payment.id,
      paymentRef: body.providerPaymentRef,
      signature: body.signature,
    });

    if (!sigValid) {
      await this.prisma.upiPayment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', failureReason: 'INVALID_PROVIDER_SIGNATURE' },
      });
      await this.emitNotification({
        userId,
        idempotencyKey: `upi-fail-${payment.id}`,
        templateCode: 'PAYMENT_FAILED',
        title: 'Payment Verification Failed',
        body: `Payment of ${formatPaiseToRupees(BigInt(payment.amountPaise))} could not be verified.`,
        category: 'SYSTEM_ALERT',
      });
      throw new UnauthorizedException({
        code: 'INVALID_PAYMENT_SIGNATURE',
        message: 'Server-side payment signature verification failed.',
      });
    }

    const verifiedAt = new Date();
    await this.prisma.upiPayment.update({
      where: { id: payment.id },
      data: {
        status: 'SUCCESS',
        providerPaymentRef: body.providerPaymentRef,
        verifiedAt,
      },
    });

    const receiptNumber = `AT-UPI-${Date.now()}-${payment.id.slice(0, 6).toUpperCase()}`;
    await this.prisma.paymentReceipt.create({
      data: {
        upiPaymentId: payment.id,
        receiptNumber,
        amount: payment.amount,
        currency: 'INR',
      },
    });

    const isReceived = payment.direction === 'RECEIVE';
    await this.emitNotification({
      userId,
      idempotencyKey: `upi-ok-${payment.id}`,
      templateCode: isReceived ? 'PAYMENT_RECEIVED' : 'PAYMENT_PAID',
      title: isReceived ? 'Payment Received (Verified)' : 'Payment Successful (Verified)',
      body: isReceived
        ? `${formatPaiseToRupees(BigInt(payment.amountPaise))} received via ${payment.counterpartyUpiId}. Ref: ${body.providerPaymentRef}`
        : `${formatPaiseToRupees(BigInt(payment.amountPaise))} paid to ${payment.counterpartyUpiId}. Ref: ${body.providerPaymentRef}`,
      category: isReceived ? 'CREDIT_ALERT' : 'DEBIT_ALERT',
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: userId,
      action: 'UPI_PAYMENT_VERIFIED',
      resourceType: 'UpiPayment',
      resourceId: payment.id,
      outcome: 'SUCCESS',
      metadata: { receiptNumber, direction: payment.direction },
    });

    return {
      verified: true,
      duplicate: false,
      status: 'SUCCESS',
      paymentId: payment.id,
      receiptNumber,
      verifiedAt,
    };
  }

  async createPaymentRequest(userId: string, body: z.infer<typeof createPaymentRequestSchema>) {
    const amountPaise = parseRupeeStringToPaise(body.amount);
    if (!amountPaise) {
      throw new BadRequestException({ code: 'INVALID_AMOUNT', message: 'Invalid INR amount.' });
    }
    const expiresAt = new Date(Date.now() + body.expiresInMinutes * 60_000);
    const created = await this.prisma.paymentRequest.create({
      data: {
        userId,
        payerUpiId: body.payerUpiId?.toLowerCase(),
        amount: paiseToDecimalString(amountPaise),
        amountPaise,
        currency: 'INR',
        note: body.note,
        status: 'PENDING',
        providerCode: this.providers.providerCode,
        expiresAt,
      },
    });
    return {
      requestId: created.id,
      status: created.status,
      amountDisplay: formatPaiseToRupees(amountPaise),
      expiresAt,
      providerConfigured: this.providers.isConfigured,
    };
  }

  async cancelPaymentRequest(userId: string, requestId: string) {
    const req = await this.prisma.paymentRequest.findFirst({ where: { id: requestId } });
    if (!req) {
      throw new NotFoundException({ code: 'REQUEST_NOT_FOUND', message: 'Payment request not found.' });
    }
    if (req.userId !== userId) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Cannot cancel another customer request.' });
    }
    if (req.status !== 'PENDING') {
      throw new ConflictException({ code: 'REQUEST_NOT_CANCELLABLE', message: 'Only pending requests can be cancelled.' });
    }
    const updated = await this.prisma.paymentRequest.update({
      where: { id: requestId },
      data: { status: 'CANCELLED' },
    });
    return { requestId: updated.id, status: updated.status };
  }

  async generateQrMetadata(userId: string, body: z.infer<typeof generatePaymentQrSchema>) {
    const amountPaise = body.amount ? parseRupeeStringToPaise(body.amount) : null;
    if (body.amount && !amountPaise) {
      throw new BadRequestException({ code: 'INVALID_AMOUNT', message: 'Invalid INR amount.' });
    }

    // NEVER invent a fake receivable UPI ID when no authorized provider has provisioned one!
    const created = await this.prisma.paymentQr.create({
      data: {
        userId,
        upiId: null,
        amount: amountPaise ? paiseToDecimalString(amountPaise) : null,
        note: body.note,
        isProvisioned: false,
        providerCode: this.providers.providerCode,
      },
    });

    return {
      qrId: created.id,
      isProvisioned: false,
      upiUri: null,
      amountDisplay: amountPaise ? formatPaiseToRupees(amountPaise) : null,
      note: created.note,
      message:
        'No live merchant/customer UPI ID has been provisioned by an authorized PSP/bank. A receivable UPI QR cannot be generated until onboarding is complete.',
    };
  }

  async listHistory(userId: string, filter?: { direction?: 'SEND' | 'RECEIVE'; status?: string }) {
    return this.prisma.upiPayment.findMany({
      where: {
        userId,
        ...(filter?.direction ? { direction: filter.direction } : {}),
        ...(filter?.status ? { status: filter.status as never } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { receipts: true },
    });
  }

  async listRequests(userId: string) {
    return this.prisma.paymentRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async addBeneficiary(userId: string, body: z.infer<typeof addBeneficiarySchema>) {
    return this.prisma.paymentBeneficiary.create({
      data: {
        userId,
        displayName: body.displayName,
        upiId: body.upiId.toLowerCase(),
        mobileMasked: body.mobileNumber ? `******${body.mobileNumber.slice(-4)}` : null,
        isVerified: false,
      },
    });
  }

  async processWebhook(rawPayload: string, signatureHeader: string, body: { eventId: string; eventType: string }) {
    if (!this.providers.verifyWebhookSignature(rawPayload, signatureHeader)) {
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'UPI payment webhook signature verification failed.',
      });
    }
    const existing = await this.prisma.paymentWebhookEvent.findFirst({
      where: { externalEventId: body.eventId },
    });
    if (existing) {
      throw new ConflictException({
        code: 'DUPLICATE_WEBHOOK_EVENT',
        message: 'Webhook event already processed.',
      });
    }
    await this.prisma.paymentWebhookEvent.create({
      data: {
        externalEventId: body.eventId,
        providerCode: this.providers.providerCode,
        eventType: body.eventType,
        signatureValid: true,
        processed: true,
        redactedPayload: { eventId: body.eventId, eventType: body.eventType },
        processedAt: new Date(),
      },
    });
    return { accepted: true, eventId: body.eventId };
  }
}
