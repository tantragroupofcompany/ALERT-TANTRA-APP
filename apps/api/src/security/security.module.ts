import { createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import {
  CanActivate,
  ExecutionContext,
  Global,
  Injectable,
  Module,
  UnauthorizedException,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  CorporateRoleCode,
  PermissionCode,
  hasPermission,
  redactSensitiveData,
} from '@alert-tantra/shared';
import { EnvService } from '../config/config.module';
import { PrismaService } from '../prisma/prisma.module';

const scryptAsync = promisify(scrypt);

@Injectable()
export class CryptoService {
  constructor(private readonly env: EnvService) {}

  /** Hash password with per-password random salt using scrypt. */
  async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    return `scrypt$${salt}$${derived.toString('hex')}`;
  }

  /** Constant-time password verification. */
  async verifyPassword(password: string, storedHash: string): Promise<boolean> {
    const parts = storedHash.split('$');
    if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
    const [, salt, hexKey] = parts;
    const derived = (await scryptAsync(password, salt, 64)) as Buffer;
    const expected = Buffer.from(hexKey, 'hex');
    if (derived.length !== expected.length) return false;
    return timingSafeEqual(derived, expected);
  }

  /** Generate cryptographically secure 6-digit numeric OTP. */
  generateOtpCode(): string {
    return randomInt(100000, 1000000).toString();
  }

  /** HMAC-SHA256 hash of OTP bound to mobile number + purpose so OTPs are never stored plaintext. */
  hashOtp(mobileNumber: string, purpose: string, otpCode: string): string {
    return createHmac('sha256', this.env.values.OTP_HMAC_SECRET)
      .update(`${mobileNumber}:${purpose}:${otpCode}`)
      .digest('hex');
  }

  verifyOtpHash(mobileNumber: string, purpose: string, otpCode: string, expectedHash: string): boolean {
    const computed = Buffer.from(this.hashOtp(mobileNumber, purpose, otpCode), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    if (computed.length !== expected.length) return false;
    return timingSafeEqual(computed, expected);
  }

  hashToken(token: string): string {
    return createHmac('sha256', this.env.values.JWT_REFRESH_SECRET).update(token).digest('hex');
  }

  generateOpaqueToken(bytes = 48): string {
    return randomBytes(bytes).toString('base64url');
  }

  verifyWebhookHmac(rawPayload: string, signatureHeader: string): boolean {
    const secret = this.env.values.PARTNER_WEBHOOK_SECRET;
    if (!secret || !signatureHeader) return false;
    const expected = createHmac('sha256', secret).update(rawPayload).digest('hex');
    const provided = signatureHeader.replace(/^sha256=/, '');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(provided, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  sanitizeForLogs<T>(data: T): unknown {
    return redactSensitiveData(data);
  }
}

export interface CustomerPrincipal {
  sub: string;
  scope: 'customer';
  mobileMasked: string;
  sessionId?: string;
}

export interface CorporatePrincipal {
  sub: string;
  scope: 'corporate';
  email: string;
  roles: CorporateRoleCode[];
  mfaVerified: boolean;
}

export const REQUIRED_PERMISSIONS_KEY = 'required_permissions';
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);

@Injectable()
export class CustomerAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly env: EnvService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: 'AUTH_REQUIRED',
        message: 'Customer access token is required.',
      });
    }

    const token = authHeader.slice(7);
    try {
      const payload = await this.jwtService.verifyAsync<CustomerPrincipal>(token, {
        secret: this.env.values.JWT_ACCESS_SECRET,
      });
      if (payload.scope !== 'customer') {
        throw new UnauthorizedException({
          code: 'INVALID_TOKEN_SCOPE',
          message: 'Invalid token scope for customer endpoint.',
        });
      }
      req.customer = payload;
      return true;
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_OR_EXPIRED_TOKEN',
        message: 'Access token is invalid or expired.',
      });
    }
  }
}

@Injectable()
export class CorporateAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly env: EnvService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: 'CORPORATE_AUTH_REQUIRED',
        message: 'Corporate access token is required.',
      });
    }

    const token = authHeader.slice(7);
    let payload: CorporatePrincipal;
    try {
      payload = await this.jwtService.verifyAsync<CorporatePrincipal>(token, {
        secret: this.env.values.CORPORATE_JWT_SECRET,
      });
    } catch {
      throw new UnauthorizedException({
        code: 'CORPORATE_TOKEN_INVALID',
        message: 'Corporate token is invalid or expired.',
      });
    }

    if (payload.scope !== 'corporate') {
      throw new UnauthorizedException({
        code: 'INVALID_TOKEN_SCOPE',
        message: 'Customer tokens cannot access corporate endpoints.',
      });
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<PermissionCode[]>(REQUIRED_PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    for (const permission of requiredPermissions) {
      if (!hasPermission(payload.roles, permission)) {
        throw new ForbiddenException({
          code: 'INSUFFICIENT_PERMISSIONS',
          message: 'Your role does not have permission to perform this action.',
        });
      }
    }

    req.employee = payload;
    return true;
  }
}

@Injectable()
export class SecurityEventService {
  constructor(private readonly prisma: PrismaService) {}

  async recordEvent(input: {
    eventType: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    description: string;
    userId?: string;
    employeeId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    try {
      await this.prisma.securityEvent.create({
        data: {
          eventType: input.eventType,
          severity: input.severity,
          description: input.description,
          userId: input.userId,
          employeeId: input.employeeId,
          metadataJson: input.metadata
            ? (redactSensitiveData(input.metadata) as object)
            : undefined,
        },
      });
    } catch {
      // Never crash request pipeline if telemetry DB is offline in Part 1 setup
    }
  }
}

@Global()
@Module({
  providers: [CryptoService, CustomerAuthGuard, CorporateAuthGuard, SecurityEventService],
  exports: [CryptoService, CustomerAuthGuard, CorporateAuthGuard, SecurityEventService],
})
export class SecurityModule {}
