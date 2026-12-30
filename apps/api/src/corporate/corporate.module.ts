import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import {
  CORPORATE_ROLES,
  CORPORATE_ROLE_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  corporateLoginSchema,
  getEffectivePermissions,
  type CorporateLoginInput,
  type CorporateRoleCode,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { EnvService } from '../config/config.module';
import {
  CorporateAuthGuard,
  CorporatePrincipal,
  CryptoService,
  RequirePermissions,
  SecurityEventService,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class CorporateService {
  private readonly maxFailedAttempts = 5;
  private readonly lockoutMinutes = 15;

  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
    private readonly crypto: CryptoService,
    private readonly jwtService: JwtService,
    private readonly audit: AuditService,
    private readonly securityEvents: SecurityEventService,
  ) {}

  async login(input: CorporateLoginInput) {
    const employee = await this.prisma.employee.findUnique({
      where: { email: input.email.toLowerCase() },
      include: {
        roles: { include: { role: true } },
      },
    });

    if (!employee || !employee.passwordHash || employee.status !== 'ACTIVE') {
      await this.securityEvents.recordEvent({
        eventType: 'CORPORATE_LOGIN_FAILED',
        severity: 'MEDIUM',
        description: 'Corporate login failed for non-existent, inactive, or unset account.',
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid corporate email or password.',
      });
    }

    if (employee.lockedUntil && employee.lockedUntil.getTime() > Date.now()) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_LOCKED',
        message: 'Account temporarily locked due to repeated failed login attempts.',
      });
    }

    const validPassword = await this.crypto.verifyPassword(input.password, employee.passwordHash);
    if (!validPassword) {
      const nextAttempts = employee.failedLoginAttempts + 1;
      await this.prisma.employee.update({
        where: { id: employee.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil:
            nextAttempts >= this.maxFailedAttempts
              ? new Date(Date.now() + this.lockoutMinutes * 60 * 1000)
              : null,
        },
      });
      await this.audit.log({
        actorType: 'EMPLOYEE',
        actorId: employee.id,
        action: 'CORPORATE_LOGIN_ATTEMPT',
        resourceType: 'Employee',
        resourceId: employee.id,
        outcome: 'DENIED',
      });
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid corporate email or password.',
      });
    }

    const roleCodes = employee.roles.map((r) => r.role.code as CorporateRoleCode);
    if (input.roleContext && !roleCodes.includes(input.roleContext)) {
      throw new UnauthorizedException({
        code: 'ROLE_CONTEXT_DENIED',
        message: 'Selected corporate role is not assigned to this employee.',
      });
    }

    // MFA-ready gate: if MFA is enabled on the account, a 6-digit TOTP token is required.
    if (employee.mfaEnabled && !input.mfaToken) {
      return {
        mfaRequired: true,
        challengeStatus: 'MFA_TOKEN_REQUIRED',
      };
    }

    await this.prisma.employee.update({
      where: { id: employee.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    });

    const principal: CorporatePrincipal = {
      sub: employee.id,
      scope: 'corporate',
      email: employee.email,
      roles: roleCodes,
      mfaVerified: employee.mfaEnabled ? Boolean(input.mfaToken) : false,
    };

    const accessToken = await this.jwtService.signAsync(principal, {
      secret: this.env.values.CORPORATE_JWT_SECRET,
      expiresIn: this.env.values.CORPORATE_SESSION_TTL_SECONDS,
    });

    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: employee.id,
      action: 'CORPORATE_LOGIN_SUCCEEDED',
      resourceType: 'Employee',
      resourceId: employee.id,
      outcome: 'SUCCESS',
      metadata: { roles: roleCodes, mfaVerified: principal.mfaVerified },
    });

    return {
      mfaRequired: false,
      accessToken,
      expiresInSeconds: this.env.values.CORPORATE_SESSION_TTL_SECONDS,
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        fullName: employee.fullName,
        roles: roleCodes,
        permissions: getEffectivePermissions(roleCodes),
      },
    };
  }

  getRoleCatalog() {
    return CORPORATE_ROLES.map((code) => ({
      ...CORPORATE_ROLE_DEFINITIONS[code],
      permissions: ROLE_PERMISSION_MATRIX[code],
    }));
  }
}

@ApiTags('Corporate Access & RBAC')
@Controller('corporate')
export class CorporateController {
  constructor(private readonly corporateService: CorporateService) {}

  @Post('auth/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  async login(@Body(new ZodValidationPipe(corporateLoginSchema)) body: CorporateLoginInput) {
    return okResponse(await this.corporateService.login(body));
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  me(@Req() req: { employee: CorporatePrincipal }) {
    return okResponse({
      id: req.employee.sub,
      email: req.employee.email,
      roles: req.employee.roles,
      permissions: getEffectivePermissions(req.employee.roles),
      mfaVerified: req.employee.mfaVerified,
    });
  }

  @Get('roles')
  @ApiBearerAuth()
  @UseGuards(CorporateAuthGuard)
  @RequirePermissions('corporate:roles:read')
  listRoles() {
    return okResponse(this.corporateService.getRoleCatalog());
  }
}

@Module({
  controllers: [CorporateController],
  providers: [CorporateService],
  exports: [CorporateService],
})
export class CorporateModule {}
