import { Injectable } from '@nestjs/common';
import type {
  AccountDiscoveryInput,
  AccountDiscoveryOutput,
  AccountLinkingInput,
  AccountLinkingOutput,
  AuthorizedBankingPartnerAdapter,
  PartnerCallbackVerificationResult,
  PartnerConsentInput,
  PartnerConsentOutput,
} from '@alert-tantra/shared';
import { CryptoService } from '../security/security.module';
import { EnvService } from '../config/config.module';

const MAX_CALLBACK_SKEW_SECONDS = 300;

/**
 * Authorized banking / Account Aggregator (AA) adapter facade.
 *
 * STRICT COMPLIANCE:
 * - ALERT TANTRA is NOT claiming to be an RBI-licensed AA or FIU.
 * - When no authorized partner credentials exist, every discovery/linking call returns
 *   honest non-live statuses.
 * - Sandbox mode ONLY runs in non-production environments when explicitly requested
 *   and always marks results `isSandbox: true` (never a real linked bank account).
 */
@Injectable()
export class BankingPartnerService implements AuthorizedBankingPartnerAdapter {
  readonly partnerCode = 'AA_PARTNER_UNCONFIGURED';
  readonly partnerType = 'AA_PARTNER' as const;
  readonly integrationStatus = 'PENDING_PARTNER_AUTH' as const;
  readonly supportsRealTimeEvents = false;

  constructor(
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
  ) {}

  async initiateAccountDiscovery(input: AccountDiscoveryInput): Promise<AccountDiscoveryOutput> {
    return {
      status: 'NOT_SUPPORTED',
      providerCode: this.partnerCode,
      isSandbox: false,
      accounts: [],
      message: `Live account discovery for ${input.bankCode} is not active. Authorized AA/partner onboarding and credentials are required.`,
    };
  }

  /**
   * Explicitly isolated sandbox discovery preview for non-production testing only.
   * Hard-blocked in production and always labelled `isSandbox: true`.
   */
  async initiateSandboxDiscovery(input: AccountDiscoveryInput): Promise<AccountDiscoveryOutput> {
    if (this.env.values.NODE_ENV === 'production') {
      return {
        status: 'FAILED',
        providerCode: 'SANDBOX_BLOCKED_IN_PRODUCTION',
        isSandbox: false,
        accounts: [],
        message: 'Sandbox account discovery is strictly disabled in production.',
      };
    }

    return {
      status: 'DISCOVERED',
      providerCode: 'SANDBOX_MOCK_ADAPTER',
      isSandbox: true,
      discoveryRef: `SBX-DISC-${input.correlationId.slice(0, 8)}`,
      accounts: [
        {
          externalAccountRef: `SBX-ACC-${input.bankCode}-0001`,
          maskedAccountNumber: 'XXXX-XXXX-0001',
          accountType: 'SAVINGS',
          isSandboxData: true,
        },
      ],
      message:
        'Sandbox preview account returned for testing ONLY — this is NOT a real bank account.',
    };
  }

  async requestAccountLinking(input: AccountLinkingInput): Promise<AccountLinkingOutput> {
    if (input.externalAccountRef.startsWith('SBX-')) {
      if (this.env.values.NODE_ENV === 'production') {
        return {
          status: 'FAILED',
          isSandbox: false,
          message: 'Sandbox account references are rejected in production.',
        };
      }
      return {
        status: 'LINKED_SANDBOX',
        isSandbox: true,
        externalLinkRef: `SBX-LINK-${input.bankCode}`,
        message: 'Account linked in SANDBOX mode only. Not a live bank connection.',
      };
    }

    return {
      status: 'FAILED',
      isSandbox: false,
      message: 'Authorized banking partner is not configured. Live linking is unavailable.',
    };
  }

  async initiateConsentRequest(input: PartnerConsentInput): Promise<PartnerConsentOutput> {
    return {
      status: 'PENDING',
      isSandbox: this.env.values.NODE_ENV !== 'production',
      message: `Consent request ${input.consentId} recorded. Awaiting customer explicit authorization / authorized AA partner routing.`,
    };
  }

  async getConsentStatus(externalConsentRef: string): Promise<PartnerConsentOutput> {
    return {
      externalConsentRef,
      status: 'PENDING',
      isSandbox: false,
      message: 'Live partner status polling requires authorized AA partner credentials.',
    };
  }

  async fetchConsentedFinancialInformation(_externalConsentRef: string): Promise<{
    available: boolean;
    isRealTimeGuaranteed: false;
    message: string;
  }> {
    return {
      available: false,
      isRealTimeGuaranteed: false,
      message:
        'Account Aggregator data access is strictly consent-based and does not guarantee real-time event delivery. Live partner credentials are not configured.',
    };
  }

  async renewConsent(externalConsentRef: string, _newExpiryIso: string): Promise<PartnerConsentOutput> {
    return {
      externalConsentRef,
      status: 'PENDING',
      isSandbox: false,
      message: 'Renewal recorded locally; live partner renewal requires authorized integration.',
    };
  }

  async revokeConsent(_externalConsentRef: string): Promise<{ revoked: boolean; message: string }> {
    return {
      revoked: true,
      message: 'Consent marked revoked locally. Partner-side revocation triggers when authorized integration is configured.',
    };
  }

  async unlinkAccount(_externalAccountRef: string): Promise<{ unlinked: boolean; message: string }> {
    return {
      unlinked: true,
      message: 'Account marked unlinked locally and related consents revoked.',
    };
  }

  verifyPartnerCallback(
    rawPayload: string,
    signatureHeader: string,
    timestampHeader?: string,
  ): PartnerCallbackVerificationResult {
    if (!signatureHeader) {
      return { valid: false, reason: 'MISSING_SIGNATURE' };
    }

    // Replay-attack protection: validate timestamp skew when provided
    if (timestampHeader) {
      const parsedMs = Date.parse(timestampHeader);
      if (Number.isNaN(parsedMs)) {
        return { valid: false, reason: 'INVALID_TIMESTAMP' };
      }
      const skewSeconds = Math.abs(Date.now() - parsedMs) / 1000;
      if (skewSeconds > MAX_CALLBACK_SKEW_SECONDS) {
        return { valid: false, reason: 'TIMESTAMP_OUT_OF_WINDOW' };
      }
    }

    const sigOk = this.crypto.verifyWebhookHmac(rawPayload, signatureHeader);
    if (!sigOk) {
      return { valid: false, reason: 'INVALID_SIGNATURE' };
    }

    try {
      const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      const eventId = typeof parsed.eventId === 'string' ? parsed.eventId : undefined;
      const eventType = typeof parsed.eventType === 'string' ? parsed.eventType : undefined;
      if (!eventId || !eventType) {
        return { valid: false, reason: 'MISSING_EVENT_METADATA' };
      }
      return { valid: true, eventId, eventType, timestampIso: timestampHeader };
    } catch {
      return { valid: false, reason: 'INVALID_JSON' };
    }
  }
}
