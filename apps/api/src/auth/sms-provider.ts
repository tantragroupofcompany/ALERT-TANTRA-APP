import { Injectable } from '@nestjs/common';
import { EnvService } from '../config/config.module';

export interface SmsOtpDispatchInput {
  mobileNumber: string;
  purpose: 'REGISTRATION' | 'LOGIN' | 'RECOVERY' | 'DEVICE_VERIFICATION';
  otpCode: string;
  expiresInSeconds: number;
}

export interface SmsOtpDispatchResult {
  deliveryStatus: 'PROVIDER_SENT' | 'DEV_MODE_CAPTURED' | 'PROVIDER_NOT_CONFIGURED';
  providerName: string;
  isDevelopmentMode: boolean;
  message: string;
}

export interface SmsOtpProvider {
  readonly providerName: string;
  sendOtp(input: SmsOtpDispatchInput): Promise<SmsOtpDispatchResult>;
}

/**
 * In-memory capture strictly for local dev/automated tests when DEV_OTP_MODE=true.
 * NEVER exposes OTP codes in HTTP responses or console logs, and is HARD-BLOCKED in production.
 */
@Injectable()
export class SmsOtpDispatcher implements SmsOtpProvider {
  private readonly devCapture = new Map<string, { code: string; capturedAt: Date }>();

  constructor(private readonly env: EnvService) {}

  get providerName(): string {
    return this.env.values.SMS_PROVIDER;
  }

  async sendOtp(input: SmsOtpDispatchInput): Promise<SmsOtpDispatchResult> {
    const { SMS_PROVIDER, DEV_OTP_MODE, NODE_ENV } = this.env.values;

    // Defense-in-depth: never allow dev OTP mode in production even if mutated at runtime.
    if (NODE_ENV !== 'production' && DEV_OTP_MODE && SMS_PROVIDER === 'dev_memory') {
      const key = `${input.mobileNumber}:${input.purpose}`;
      this.devCapture.set(key, { code: input.otpCode, capturedAt: new Date() });
      return {
        deliveryStatus: 'DEV_MODE_CAPTURED',
        providerName: 'dev_memory',
        isDevelopmentMode: true,
        message:
          'Development OTP mode active. No real SMS was sent. Configure an authorized SMS provider for production.',
      };
    }

    if (SMS_PROVIDER === 'none' || !this.env.values.SMS_API_KEY) {
      return {
        deliveryStatus: 'PROVIDER_NOT_CONFIGURED',
        providerName: SMS_PROVIDER,
        isDevelopmentMode: false,
        message:
          'SMS provider credentials are not configured. No SMS was delivered. Configure an authorized DLT-compliant provider.',
      };
    }

    // Adapter boundary for approved production providers (twilio / msg91 / aws_sns).
    // Do NOT send real traffic or fabricate delivery without authorized credentials & integration tests.
    return {
      deliveryStatus: 'PROVIDER_NOT_CONFIGURED',
      providerName: SMS_PROVIDER,
      isDevelopmentMode: false,
      message: `Adapter slot reserved for ${SMS_PROVIDER}. Complete authorized provider credentials and DLT template verification before enabling live SMS delivery.`,
    };
  }

  /**
   * Test-only helper to read the latest OTP captured in dev_memory mode.
   * Throws immediately outside test/development environments.
   */
  readCapturedOtpForTest(
    mobileNumber: string,
    purpose: SmsOtpDispatchInput['purpose'],
  ): string | undefined {
    if (this.env.values.NODE_ENV === 'production' || !this.env.values.DEV_OTP_MODE) {
      throw new Error('Development OTP capture is disabled in this environment.');
    }
    return this.devCapture.get(`${mobileNumber}:${purpose}`)?.code;
  }

  clearCapturedOtps(): void {
    this.devCapture.clear();
  }
}
