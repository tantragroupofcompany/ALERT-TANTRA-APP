import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it, vi } from 'vitest';
import { EnvService } from './config/config.module';
import { CorporateAuthGuard } from './security/security.module';

const ENV = {
  NODE_ENV: 'test',
  API_PORT: '4001',
  API_PREFIX: 'api/v1',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  DATABASE_URL: 'postgresql://test_user:test_pass@localhost:5432/alert_tantra_test?schema=public',
  JWT_ACCESS_SECRET: 'part8_test_access_secret_min_32_characters_01',
  JWT_REFRESH_SECRET: 'part8_test_refresh_secret_min_32_characters_02',
  OTP_HMAC_SECRET: 'part8_test_otp_hmac_secret_min_32_characters_03',
  CORPORATE_JWT_SECRET: 'part8_test_corporate_secret_min_32_characters_04',
};

describe('Part 8 — Executive & Corporate Management RBAC Isolation', () => {
  it('enforces strict server-side permissions across Founder, CEO & MD, Chairman, and Staff', async () => {
    Object.assign(process.env, ENV);
    const env = new EnvService();
    const jwt = new JwtService();
    const reflector = new Reflector();
    const guard = new CorporateAuthGuard(jwt, env, reflector);

    const makeTok = (roles: string[]) =>
      jwt.signAsync(
        { sub: 'emp-1', scope: 'corporate', email: 'exec@alerttantra.com', roles, mfaVerified: true },
        { secret: ENV.CORPORATE_JWT_SECRET },
      );

    const makeCtx = (tok: string, perms: string[]) => {
      vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(perms);
      return {
        switchToHttp: () => ({ getRequest: () => ({ headers: { authorization: `Bearer ${tok}` } }) }),
        getHandler: () => ({}),
        getClass: () => ({}),
      } as never;
    };

    const founder = await makeTok(['FOUNDER']);
    const ceo = await makeTok(['CEO_MD']);
    const chairman = await makeTok(['CHAIRMAN']);
    const support = await makeTok(['CUSTOMER_SUPPORT']);

    // Executive overview allowed for Founder, CEO & MD, Chairman; denied for Support
    expect(await guard.canActivate(makeCtx(founder, ['executive:dashboard:read']))).toBe(true);
    expect(await guard.canActivate(makeCtx(ceo, ['executive:dashboard:read']))).toBe(true);
    expect(await guard.canActivate(makeCtx(chairman, ['executive:dashboard:read']))).toBe(true);
    await expect(guard.canActivate(makeCtx(support, ['executive:dashboard:read']))).rejects.toThrow(ForbiddenException);

    // Employee creation restricted — Chairman & Support denied
    await expect(guard.canActivate(makeCtx(chairman, ['corporate:employees:manage']))).rejects.toThrow(ForbiddenException);
    await expect(guard.canActivate(makeCtx(support, ['corporate:employees:manage']))).rejects.toThrow(ForbiddenException);

    // Unauthenticated rejected
    await expect(
      guard.canActivate({ switchToHttp: () => ({ getRequest: () => ({ headers: {} }) }), getHandler: () => ({}), getClass: () => ({}) } as never),
    ).rejects.toThrow(UnauthorizedException);
  });
});
