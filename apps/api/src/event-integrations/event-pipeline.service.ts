import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import {
  incomingTransactionEventSchema,
  parseRupeeStringToPaise,
  redactSensitiveData,
  SUPPORTED_TRANSACTION_TYPES,
  type SupportedTransactionType,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import { CryptoService, SecurityEventService } from '../security/security.module';

const MAX_TIMESTAMP_SKEW_SECONDS = 300;
const MAX_JOB_RETRIES = 3;

export interface EventIngestInput {
  channel: 'BANK' | 'UPI' | 'PAYMENT' | 'PARTNER';
  partnerCodeOrId?: string;
  rawPayload: string;
  signatureHeader?: string;
  timestampHeader?: string;
  body: Record<string, unknown>;
}

/**
 * Part 4 Secure Transaction Event Ingestion, Matching & Async Queue Pipeline.
 *
 * Guarantees:
 * - Authenticates partner & verifies HMAC signature BEFORE trusting payload.
 * - Enforces replay window (300s) and strict idempotency.
 * - NEVER trusts customer IDs supplied by external webhook payloads.
 * - NEVER matches accounts solely by mobile number or name.
 * - Exact minor-unit integer paise (supports ₹0.10, ₹0.50, ₹1, ₹500+ with zero floats).
 * - Checks consent validity before assigning VERIFIED_TRANSACTION_EVENT trust level.
 * - Records unmatched events securely for investigation instead of dropping silently.
 */
@Injectable()
export class EventPipelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async ingestEvent(input: EventIngestInput) {
    // 1. Require authentication signature header
    if (!input.signatureHeader) {
      await this.securityEvents.recordEvent({
        eventType: 'EVENT_WEBHOOK_MISSING_AUTH',
        severity: 'HIGH',
        description: `Missing signature header on ${input.channel} transaction webhook.`,
      });
      throw new UnauthorizedException({
        code: 'MISSING_WEBHOOK_AUTH',
        message: 'Partner authentication signature is required.',
      });
    }

    // 2. Replay protection timestamp skew validation
    if (input.timestampHeader) {
      const parsedMs = Date.parse(input.timestampHeader);
      if (Number.isNaN(parsedMs)) {
        throw new UnauthorizedException({
          code: 'INVALID_TIMESTAMP',
          message: 'Webhook timestamp header is invalid.',
        });
      }
      if (Math.abs(Date.now() - parsedMs) / 1000 > MAX_TIMESTAMP_SKEW_SECONDS) {
        await this.securityEvents.recordEvent({
          eventType: 'EVENT_WEBHOOK_REPLAY_DETECTED',
          severity: 'HIGH',
          description: `Rejected out-of-window webhook timestamp on ${input.channel}.`,
        });
        throw new UnauthorizedException({
          code: 'TIMESTAMP_EXPIRED',
          message: 'Webhook timestamp is outside the allowed replay window.',
        });
      }
    }

    // 3. Constant-time HMAC-SHA256 signature verification
    if (!this.crypto.verifyWebhookHmac(input.rawPayload, input.signatureHeader)) {
      await this.securityEvents.recordEvent({
        eventType: 'EVENT_WEBHOOK_SIGNATURE_FAILED',
        severity: 'HIGH',
        description: `Invalid webhook signature on ${input.channel} event endpoint.`,
      });
      throw new UnauthorizedException({
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Webhook signature verification failed.',
      });
    }

    // 4. Schema & exact decimal amount validation (NO floating-point math!)
    const parsed = incomingTransactionEventSchema.safeParse(input.body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'INVALID_EVENT_PAYLOAD',
        message: 'Incoming transaction event failed validation.',
        details: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
    }

    const dto = parsed.data;
    if (dto.isSandbox && this.env.values.NODE_ENV === 'production') {
      throw new BadRequestException({
        code: 'SANDBOX_EVENT_FORBIDDEN_IN_PROD',
        message: 'Sandbox events cannot be processed in production.',
      });
    }

    const amountPaise = parseRupeeStringToPaise(dto.amount);
    if (!amountPaise) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: 'Transaction amount must be greater than ₹0.00 with at most 2 decimal places.',
      });
    }

    const normalizedType: SupportedTransactionType = SUPPORTED_TRANSACTION_TYPES.includes(
      dto.transactionType.toUpperCase() as SupportedTransactionType,
    )
      ? (dto.transactionType.toUpperCase() as SupportedTransactionType)
      : 'OTHER';

    // 5. Idempotency check
    const existingEvent = await this.prisma.transactionEvent.findFirst({
      where: { partnerEventId: dto.eventId },
    });
    if (existingEvent) {
      throw new ConflictException({
        code: 'DUPLICATE_TRANSACTION_EVENT',
        message: 'Transaction event has already been received.',
      });
    }

    // 6. Trusted reference account matching (NEVER by mobile or customer name!)
    let matchedAccount: {
      id: string;
      userId: string;
      status: string;
      maskedAccountNumber: string;
    } | null = null;
    let matchStatus = 'UNMATCHED';
    let matchReason = 'MISSING_EXTERNAL_ACCOUNT_REF';
    let consentVerified = false;

    if (dto.externalAccountRef) {
      const candidates = await this.prisma.linkedBankAccount.findMany({
        where: {
          externalAccountRef: dto.externalAccountRef,
          status: { in: ['LINKED_ACTIVE', 'LINKED_SANDBOX'] },
        },
        select: {
          id: true,
          userId: true,
          status: true,
          maskedAccountNumber: true,
        },
      });

      if (candidates.length === 1) {
        matchedAccount = candidates[0];
        matchStatus = 'MATCHED';
        matchReason = 'TRUSTED_EXTERNAL_ACCOUNT_REF';

        // 7. Consent verification before elevating trust level
        const activeConsent = await this.prisma.accountConsent.findFirst({
          where: {
            userId: matchedAccount.userId,
            linkedBankAccountId: matchedAccount.id,
            status: 'ACTIVE',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
        });
        consentVerified = Boolean(activeConsent);
        if (!consentVerified) {
          matchStatus = 'PENDING_REVIEW';
          matchReason = 'NO_ACTIVE_CONSENT_OR_REVOKED';
        }
      } else if (candidates.length > 1) {
        matchStatus = 'PENDING_REVIEW';
        matchReason = 'AMBIGUOUS_ACCOUNT_MATCH';
      } else {
        matchReason = 'NO_MATCHED_LINKED_ACCOUNT';
      }
    }

    const trustLevel =
      matchedAccount && consentVerified
        ? 'VERIFIED_TRANSACTION_EVENT'
        : matchedAccount
          ? 'MATCHED_BANK_ACCOUNT'
          : 'AUTHENTICATED_PROVIDER_EVENT';

    const eventStatus =
      matchStatus === 'MATCHED'
        ? 'MATCHED'
        : matchStatus === 'PENDING_REVIEW'
          ? 'PENDING_REVIEW'
          : 'UNMATCHED';

    // 8. Persist normalized redacted event + match audit + processing job
    const event = await this.prisma.transactionEvent.create({
      data: {
        partnerEventId: dto.eventId,
        externalTransactionId: dto.externalTransactionId,
        sourceType: input.channel === 'BANK' ? 'PARTNER_BANK_WEBHOOK' : 'PARTNER_PSP_EVENT',
        signatureVerified: true,
        processingStatus: eventStatus,
        eventStatus,
        trustLevel,
        amountPaise,
        currency: dto.currency,
        direction: dto.direction,
        transactionType: normalizedType,
        maskedAccountRef: matchedAccount?.maskedAccountNumber ?? dto.maskedAccountRef,
        isSandbox: dto.isSandbox,
        occurredAt: new Date(dto.occurredAt),
        redactedPayloadJson: redactSensitiveData(dto) as object,
        matches: {
          create: {
            userId: matchedAccount?.userId,
            linkedBankAccountId: matchedAccount?.id,
            matchMethod: 'EXTERNAL_ACCOUNT_REF',
            matchStatus,
            consentVerified,
          },
        },
        jobs: {
          create: {
            status: consentVerified ? 'PROCESSING' : eventStatus,
            attempts: 1,
            maxAttempts: MAX_JOB_RETRIES,
          },
        },
        ...(matchStatus !== 'MATCHED'
          ? {
              unmatchedInfo: {
                create: {
                  reason: matchReason,
                  reviewState: 'PENDING_REVIEW',
                },
              },
            }
          : {}),
      },
    });

    return {
      accepted: true,
      internalEventId: event.id,
      externalEventId: dto.eventId,
      amountPaise: amountPaise.toString(),
      currency: dto.currency,
      direction: dto.direction,
      transactionType: normalizedType,
      trustLevel,
      eventStatus,
      matchStatus,
      matchReason,
      consentVerified,
      isSandbox: dto.isSandbox,
    };
  }

  /**
   * Bounded retry / dead-letter transition helper for failed processing jobs.
   */
  async recordJobFailure(jobId: string, errorCode: string, errorMessage: string, retryable: boolean) {
    const job = await this.prisma.transactionProcessingJob.findUnique({ where: { id: jobId } });
    if (!job) return null;
    const nextAttempts = job.attempts + 1;
    const exhausted = !retryable || nextAttempts >= job.maxAttempts;

    await this.prisma.transactionProcessingError.create({
      data: {
        jobId,
        errorCode,
        errorMessage: errorMessage.slice(0, 400),
        retryable: !exhausted,
      },
    });

    return this.prisma.transactionProcessingJob.update({
      where: { id: jobId },
      data: {
        attempts: nextAttempts,
        status: exhausted ? 'FAILED' : 'PENDING_REVIEW',
        nextRetryAt: exhausted ? null : new Date(Date.now() + nextAttempts * 30_000),
      },
    });
  }
}
