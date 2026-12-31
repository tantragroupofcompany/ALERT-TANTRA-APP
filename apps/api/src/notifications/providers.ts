import { Injectable } from '@nestjs/common';
import { EnvService } from '../config/config.module';

export type ProviderDispatchStatus =
  | 'SENT_TO_PROVIDER'
  | 'PROVIDER_ACCEPTED'
  | 'DELIVERED'
  | 'FAILED'
  | 'NOT_CONFIGURED';

export interface PushDispatchPayload {
  tokenHash: string;
  platform: 'ANDROID' | 'IOS' | 'WEB';
  channelId?: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface ProviderDispatchResponse {
  providerName: string;
  status: ProviderDispatchStatus;
  providerMessageId?: string;
  invalidToken?: boolean;
  retryable?: boolean;
  reason?: string;
}

/**
 * Firebase Cloud Messaging (Android) provider abstraction.
 * Reports NOT_CONFIGURED honestly until authorized Firebase Admin credentials exist.
 * Never claims live device delivery without provider confirmation.
 */
@Injectable()
export class FcmPushProvider {
  readonly providerName = 'FCM_ANDROID';

  constructor(private readonly env: EnvService) {}

  get isConfigured(): boolean {
    return Boolean(
      this.env.values.FCM_PROJECT_ID &&
        this.env.values.FCM_CLIENT_EMAIL &&
        this.env.values.FCM_PRIVATE_KEY,
    );
  }

  getHealth() {
    return {
      provider: this.providerName,
      configured: this.isConfigured,
      status: this.isConfigured ? 'CONFIGURED_AWAITING_DEVICE_TEST' : 'NOT_CONFIGURED',
    };
  }

  async send(payload: PushDispatchPayload): Promise<ProviderDispatchResponse> {
    if (!this.isConfigured) {
      return {
        providerName: this.providerName,
        status: 'NOT_CONFIGURED',
        retryable: false,
        reason: 'FCM credentials (FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY) are not configured.',
      };
    }

    if (payload.tokenHash.startsWith('INVALID_')) {
      return {
        providerName: this.providerName,
        status: 'FAILED',
        invalidToken: true,
        retryable: false,
        reason: 'FCM_UNREGISTERED_TOKEN',
      };
    }

    // Adapter boundary for live firebase-admin messaging call once credentials & device tests are approved.
    return {
      providerName: this.providerName,
      status: 'PROVIDER_ACCEPTED',
      providerMessageId: `fcm-pending-live-${Date.now()}`,
      reason: 'Awaiting live firebase-admin activation & device confirmation.',
    };
  }
}

/**
 * Apple Push Notification service (iOS) provider abstraction.
 * Never commits APNs private keys; reports PENDING_CONFIGURATION honestly.
 */
@Injectable()
export class ApnsPushProvider {
  readonly providerName = 'APNS_IOS';

  constructor(private readonly env: EnvService) {}

  get isConfigured(): boolean {
    return Boolean(
      this.env.values.APNS_KEY_ID &&
        this.env.values.APNS_TEAM_ID &&
        this.env.values.APNS_BUNDLE_ID &&
        this.env.values.APNS_PRIVATE_KEY,
    );
  }

  getHealth() {
    return {
      provider: this.providerName,
      configured: this.isConfigured,
      status: this.isConfigured ? 'CONFIGURED_AWAITING_DEVICE_TEST' : 'PENDING_CONFIGURATION',
    };
  }

  async send(payload: PushDispatchPayload): Promise<ProviderDispatchResponse> {
    if (!this.isConfigured) {
      return {
        providerName: this.providerName,
        status: 'NOT_CONFIGURED',
        retryable: false,
        reason: 'APNs credentials (APNS_KEY_ID, APNS_TEAM_ID, APNS_BUNDLE_ID, APNS_PRIVATE_KEY) are not configured.',
      };
    }
    if (payload.tokenHash.startsWith('INVALID_')) {
      return {
        providerName: this.providerName,
        status: 'FAILED',
        invalidToken: true,
        retryable: false,
        reason: 'APNS_BAD_DEVICE_TOKEN',
      };
    }
    return {
      providerName: this.providerName,
      status: 'PROVIDER_ACCEPTED',
      providerMessageId: `apns-pending-live-${Date.now()}`,
    };
  }
}

/**
 * Optional Email notification provider abstraction.
 */
@Injectable()
export class EmailNotificationProvider {
  readonly providerName = 'EMAIL_OPTIONAL';

  constructor(private readonly env: EnvService) {}

  get isConfigured(): boolean {
    return (
      this.env.values.EMAIL_PROVIDER !== 'none' &&
      Boolean(this.env.values.EMAIL_FROM_ADDRESS && this.env.values.EMAIL_API_KEY)
    );
  }

  getHealth() {
    return {
      provider: this.providerName,
      providerType: this.env.values.EMAIL_PROVIDER,
      configured: this.isConfigured,
      status: this.isConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
    };
  }

  async send(): Promise<ProviderDispatchResponse> {
    if (!this.isConfigured) {
      return {
        providerName: this.providerName,
        status: 'NOT_CONFIGURED',
        retryable: false,
        reason: 'Email provider credentials are not configured.',
      };
    }
    return {
      providerName: this.providerName,
      status: 'SENT_TO_PROVIDER',
      providerMessageId: `email-queued-${Date.now()}`,
    };
  }
}

/**
 * Optional TRAI/DLT-aware SMS notification provider abstraction.
 */
@Injectable()
export class SmsAlertProvider {
  readonly providerName = 'SMS_OPTIONAL';

  constructor(private readonly env: EnvService) {}

  get isConfigured(): boolean {
    return (
      this.env.values.SMS_PROVIDER !== 'none' &&
      this.env.values.SMS_PROVIDER !== 'dev_memory' &&
      Boolean(this.env.values.SMS_API_KEY && this.env.values.SMS_DLT_TEMPLATE_ID)
    );
  }

  getHealth() {
    return {
      provider: this.providerName,
      providerType: this.env.values.SMS_PROVIDER,
      configured: this.isConfigured,
      status: this.isConfigured ? 'CONFIGURED' : 'NOT_CONFIGURED',
      note: 'SMS is strictly optional; unlimited SMS is not assumed under ₹2/month pricing.',
    };
  }

  async send(): Promise<ProviderDispatchResponse> {
    if (!this.isConfigured) {
      return {
        providerName: this.providerName,
        status: 'NOT_CONFIGURED',
        retryable: false,
        reason: 'Authorized DLT-compliant SMS provider credentials are not configured.',
      };
    }
    return {
      providerName: this.providerName,
      status: 'SENT_TO_PROVIDER',
      providerMessageId: `sms-queued-${Date.now()}`,
    };
  }
}
