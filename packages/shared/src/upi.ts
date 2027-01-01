import { z } from 'zod';
import { parseRupeeStringToPaise } from './events';

/**
 * Shared UPI Payment, QR Validation & TPAP/PSP Authorization Contracts.
 *
 * SECURITY & COMPLIANCE:
 * - Never ask for or store UPI PIN, ATM PIN, card PIN, or bank passwords.
 * - Merchant payment collection via PG is NOT equivalent to P2P TPAP/PSP transfer access.
 * - Arbitrary URLs or malformed QR payloads are strictly rejected.
 */

export const UPI_PAYMENT_STATUSES = [
  'CREATED',
  'PENDING',
  'PROCESSING',
  'SUCCESS',
  'FAILED',
  'CANCELLED',
  'EXPIRED',
  'REFUNDED',
] as const;

export type UpiPaymentStatus = (typeof UPI_PAYMENT_STATUSES)[number];

export const UPI_PAYMENT_DIRECTIONS = ['SEND', 'RECEIVE', 'REQUEST'] as const;
export type UpiPaymentDirection = (typeof UPI_PAYMENT_DIRECTIONS)[number];

export const UPI_AUTHORIZATION_NOTICE =
  'Direct person-to-person (P2P) UPI transfers require an authorized TPAP/PSP/sponsor-bank agreement and NPCI approval. ALERT TANTRA never asks for or stores your UPI PIN; PIN entry occurs only inside an authorized UPI app or approved payment-provider flow.';

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,64}$/;

export function isValidUpiId(vpa: string): boolean {
  const cleaned = vpa.trim();
  if (!cleaned || cleaned.includes('..') || cleaned.startsWith('.') || cleaned.endsWith('.')) {
    return false;
  }
  return UPI_VPA_REGEX.test(cleaned);
}

export interface ParsedUpiQr {
  valid: boolean;
  reason?: string;
  payeeAddress?: string;
  payeeName?: string;
  amountRupees?: string;
  amountPaise?: string;
  currency?: string;
  note?: string;
  merchantCode?: string;
  transactionRef?: string;
}

/**
 * Safely parses and validates `upi://pay?...` QR payloads.
 * Strictly rejects `http:`, `https:`, `javascript:`, `intent:`, malformed VPAs, and invalid amounts.
 */
export function parseUpiQrUri(raw: string): ParsedUpiQr {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1024) {
    return { valid: false, reason: 'QR payload is empty or exceeds maximum length.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid QR URI format.' };
  }

  if (parsed.protocol.toLowerCase() !== 'upi:' || parsed.hostname.toLowerCase() !== 'pay') {
    return {
      valid: false,
      reason: 'Only standard upi://pay QR codes are accepted. Arbitrary URLs are blocked.',
    };
  }

  const pa = (parsed.searchParams.get('pa') ?? '').trim();
  if (!isValidUpiId(pa)) {
    return { valid: false, reason: 'QR code does not contain a valid payee UPI ID (pa).' };
  }

  const cu = (parsed.searchParams.get('cu') ?? 'INR').trim().toUpperCase();
  if (cu !== 'INR') {
    return { valid: false, reason: 'Only INR UPI QR codes are supported.' };
  }

  const amRaw = parsed.searchParams.get('am')?.trim();
  let amountPaise: string | undefined;
  let amountRupees: string | undefined;
  if (amRaw) {
    const parsedPaise = parseRupeeStringToPaise(amRaw);
    if (!parsedPaise) {
      return { valid: false, reason: 'QR code contains an invalid payment amount (am).' };
    }
    amountPaise = parsedPaise.toString();
    amountRupees = amRaw;
  }

  return {
    valid: true,
    payeeAddress: pa.toLowerCase(),
    payeeName: parsed.searchParams.get('pn')?.trim().slice(0, 100) || undefined,
    amountRupees,
    amountPaise,
    currency: 'INR',
    note: parsed.searchParams.get('tn')?.trim().slice(0, 120) || undefined,
    merchantCode: parsed.searchParams.get('mc')?.trim().slice(0, 16) || undefined,
    transactionRef: parsed.searchParams.get('tr')?.trim().slice(0, 64) || undefined,
  };
}

export const initiateUpiPaymentSchema = z.object({
  receiverUpiId: z
    .string()
    .trim()
    .refine(isValidUpiId, 'Enter a valid UPI ID (e.g., name@bank).'),
  receiverName: z.string().trim().min(2).max(100).optional(),
  receiverMobile: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.')
    .optional(),
  amount: z
    .string()
    .trim()
    .refine((v) => parseRupeeStringToPaise(v) !== null, 'Enter a valid INR amount (e.g., 1.00 or 0.50).'),
  note: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const verifyUpiPaymentSchema = z.object({
  paymentId: z.string().trim().min(1).max(80),
  providerPaymentRef: z.string().trim().min(3).max(120),
  signature: z.string().trim().min(8).max(256),
});

export const createPaymentRequestSchema = z.object({
  payerUpiId: z
    .string()
    .trim()
    .refine(isValidUpiId, 'Enter a valid payer UPI ID.')
    .optional(),
  amount: z
    .string()
    .trim()
    .refine((v) => parseRupeeStringToPaise(v) !== null, 'Enter a valid INR amount.'),
  note: z.string().trim().max(120).optional(),
  expiresInMinutes: z.number().int().min(5).max(10080).optional().default(1440),
});

export const generatePaymentQrSchema = z.object({
  amount: z
    .string()
    .trim()
    .refine((v) => parseRupeeStringToPaise(v) !== null, 'Enter a valid INR amount.')
    .optional(),
  note: z.string().trim().max(120).optional(),
});

export const addBeneficiarySchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  upiId: z
    .string()
    .trim()
    .refine(isValidUpiId, 'Enter a valid UPI ID.'),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/)
    .optional(),
});
