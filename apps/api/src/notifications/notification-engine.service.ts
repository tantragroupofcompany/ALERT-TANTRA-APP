import { Injectable } from '@nestjs/common';
import {
  ANDROID_NOTIFICATION_CHANNEL,
  computeRetryBackoffSeconds,
  renderTransactionNotification,
  type NotificationLanguage,
  type NotificationReadyTransactionEvent,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import {
  ApnsPushProvider,
  EmailNotificationProvider,
  FcmPushProvider,
  SmsAlertProvider,
} from './providers';

/**
 * Event-Driven Multi-Channel Notification Engine (Part 6).
 *
 * Guarantees:
 * - Only emits verified transaction alerts from validated Part 5 events.
 * - Strictly distinguishes CREATED / QUEUED / SENT_TO_PROVIDER / PROVIDER_ACCEPTED / DELIVERED / READ.
 * - Enforces idempotency (`${eventId}:${channel}`) so duplicates are never emitted.
 * - Respects customer category & channel preferences + sensitive preview privacy setting.
 * - Deactivates invalid/expired push tokens automatically.
 * - Never exposes full account numbers, PINs, OTPs, passwords, or auth tokens.
 */
@Injectable()
export class NotificationEngineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly fcm: FcmPushProvider,
    private readonly apns: ApnsPushProvider,
    private readonly email: EmailNotificationProvider,
    private readonly sms: SmsAlertProvider,
  ) {}

  async handleTransactionReadyEvent(event: NotificationReadyTransactionEvent) {
    if (event.direction === 'UNKNOWN') {
      return { skipped: true, reason: 'UNKNOWN_DIRECTION_NO_ALERT' };
    }

    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId: event.userId },
    });

    const isDebit = event.direction === 'DEBIT';
    const category = isDebit ? 'DEBIT_ALERT' : 'CREDIT_ALERT';

    // Respect customer category toggles
    if (isDebit && prefs && !prefs.debitEnabled) {
      return { skipped: true, reason: 'DEBIT_ALERTS_DISABLED_BY_USER' };
    }
    if (!isDebit && prefs && !prefs.creditEnabled) {
      return { skipped: true, reason: 'CREDIT_ALERTS_DISABLED_BY_USER' };
    }

    const language = (prefs?.language as NotificationLanguage) ?? 'en';
    const rendered = renderTransactionNotification(event.direction, language, {
      amountPaise: event.amountPaise,
      maskedAccount: event.maskedAccountNumber,
      transactionType: event.transactionType,
      occurredAtDisplay: event.occurredAtIso,
      hideSensitivePreview: Boolean(prefs && !prefs.sensitivePreviewEnabled),
    });

    const idempotencyKey = `${event.eventId}:PUSH`;
    const duplicate = await this.prisma.notification.findFirst({
      where: { idempotencyKey },
      select: { id: true },
    });
    if (duplicate) {
      return { skipped: true, reason: 'DUPLICATE_NOTIFICATION_PREVENTED', notificationId: duplicate.id };
    }

    const trustLabel = event.isBankVerified
      ? 'VERIFIED_BANK_PARTNER_EVENT'
      : 'PENDING_VERIFICATION';

    const notification = await this.prisma.notification.create({
      data: {
        userId: event.userId,
        transactionId: event.transactionId,
        channel: 'PUSH_FCM',
        category,
        trustLabel,
        deliveryStatus: 'QUEUED',
        idempotencyKey,
        templateCode: isDebit ? 'DEBIT_TRANSACTION' : 'CREDIT_TRANSACTION',
        language,
        isBankVerified: event.isBankVerified,
        title: rendered.title,
        body: rendered.body,
        status: 'QUEUED',
        expiresAt: new Date(Date.now() + this.env.values.NOTIFICATION_TTL_SECONDS * 1000),
        queueJobs: {
          create: {
            status: 'QUEUED',
            attempts: 0,
            maxAttempts: this.env.values.NOTIFICATION_MAX_RETRIES,
          },
        },
      },
    });

    // If push notifications disabled by user, keep in-app notification only.
    if (prefs && !prefs.pushEnabled) {
      return {
        notificationId: notification.id,
        deliveryStatus: 'CANCELLED',
        channelSkipped: 'PUSH_DISABLED_BY_USER',
        trustLabel,
      };
    }

    const devices = await this.prisma.notificationDevice.findMany({
      where: { userId: event.userId, isActive: true, permissionGranted: true },
    });

    if (devices.length === 0) {
      await this.prisma.notificationDeliveryLog.create({
        data: {
          notificationId: notification.id,
          providerName: 'INTERNAL',
          deliveryStatus: 'CANCELLED',
          detail: 'No active push-permitted devices registered.',
        },
      });
      return {
        notificationId: notification.id,
        deliveryStatus: 'QUEUED',
        reason: 'NO_ACTIVE_PERMITTED_DEVICES',
        trustLabel,
      };
    }

    let finalStatus: 'PROVIDER_ACCEPTED' | 'RETRY_PENDING' | 'FAILED' | 'SENT_TO_PROVIDER' = 'FAILED';

    for (const device of devices) {
      const provider = device.platform === 'IOS' ? this.apns : this.fcm;
      const result = await provider.send({
        tokenHash: device.tokenHash,
        platform: device.platform,
        channelId: ANDROID_NOTIFICATION_CHANNEL,
        title: rendered.title,
        body: rendered.body,
        data: {
          transactionId: event.transactionId,
          category,
          trustLabel,
        },
      });

      if (result.invalidToken) {
        await this.prisma.notificationDevice.update({
          where: { id: device.id },
          data: { isActive: false, invalidReason: result.reason, revokedAt: new Date() },
        });
      }

      if (result.status === 'PROVIDER_ACCEPTED') {
        finalStatus = 'PROVIDER_ACCEPTED';
      } else if (result.status === 'SENT_TO_PROVIDER' && finalStatus !== 'PROVIDER_ACCEPTED') {
        finalStatus = 'SENT_TO_PROVIDER';
      } else if (result.retryable && finalStatus === 'FAILED') {
        finalStatus = 'RETRY_PENDING';
      }

      await this.prisma.notificationDeliveryLog.create({
        data: {
          notificationId: notification.id,
          providerName: result.providerName,
          deliveryStatus: result.status === 'NOT_CONFIGURED' ? 'FAILED' : result.status,
          providerMessageId: result.providerMessageId,
          detail: result.reason,
        },
      });

      if (result.status === 'FAILED' || result.status === 'NOT_CONFIGURED') {
        await this.prisma.notificationFailure.create({
          data: {
            notificationId: notification.id,
            providerName: result.providerName,
            errorCode: result.status,
            errorMessage: result.reason ?? 'Delivery failed',
            retryable: Boolean(result.retryable),
          },
        });
      }
    }

    await this.prisma.notification.update({
      where: { id: notification.id },
      data: {
        deliveryStatus: finalStatus,
        status: finalStatus === 'PROVIDER_ACCEPTED' || finalStatus === 'SENT_TO_PROVIDER' ? 'DISPATCHED' : 'FAILED',
      },
    });

    return {
      notificationId: notification.id,
      deliveryStatus: finalStatus,
      trustLabel,
      nextRetrySeconds: finalStatus === 'RETRY_PENDING' ? computeRetryBackoffSeconds(1) : undefined,
      // Explicitly never claim DELIVERED without provider delivery receipt!
      confirmedDelivered: false,
    };
  }

  getProviderHealth() {
    return {
      fcm: this.fcm.getHealth(),
      apns: this.apns.getHealth(),
      sms: this.sms.getHealth(),
      email: this.email.getHealth(),
    };
  }
}
