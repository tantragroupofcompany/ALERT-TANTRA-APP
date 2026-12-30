import {
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { COMPLIANCE_DISCLOSURES } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { okResponse } from '../common/http';

@ApiTags('Consent Management')
@ApiBearerAuth()
@Controller('consents')
@UseGuards(CustomerAuthGuard)
export class ConsentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: { customer: CustomerPrincipal }) {
    const consents = await this.prisma.accountConsent.findMany({
      where: { userId: req.customer.sub },
      include: { history: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse({
      consents,
      aaDisclosure: COMPLIANCE_DISCLOSURES.aaNotGuaranteedRealTime,
    });
  }

  @Post(':consentId/revoke')
  async revoke(
    @Req() req: { customer: CustomerPrincipal },
    @Param('consentId') consentId: string,
  ) {
    const existing = await this.prisma.accountConsent.findFirst({
      where: { id: consentId, userId: req.customer.sub },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'CONSENT_NOT_FOUND',
        message: 'Consent record not found.',
      });
    }

    const updated = await this.prisma.accountConsent.update({
      where: { id: existing.id },
      data: {
        status: 'REVOKED',
        revokedAt: new Date(),
        history: {
          create: {
            previousState: existing.status,
            newState: 'REVOKED',
            reason: 'Revoked by customer',
            actorType: 'CUSTOMER',
            actorId: req.customer.sub,
          },
        },
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: req.customer.sub,
      action: 'CUSTOMER_CONSENT_REVOKED',
      resourceType: 'AccountConsent',
      resourceId: existing.id,
      outcome: 'SUCCESS',
    });

    return okResponse(updated);
  }
}

@Module({
  controllers: [ConsentsController],
})
export class ConsentsModule {}
