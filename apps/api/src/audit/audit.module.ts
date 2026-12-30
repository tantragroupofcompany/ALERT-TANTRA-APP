import {
  Controller,
  Get,
  Global,
  Injectable,
  Module,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { paginationQuerySchema, redactSensitiveData } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CorporateAuthGuard, RequirePermissions } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

export interface AuditLogInput {
  actorType: 'CUSTOMER' | 'EMPLOYEE' | 'SYSTEM' | 'WEBHOOK_PARTNER';
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  outcome: 'SUCCESS' | 'DENIED' | 'FAILURE';
  requestId?: string;
  ipAddressMasked?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditLogInput): Promise<void> {
    const safeMetadata = entry.metadata
      ? (redactSensitiveData(entry.metadata) as object)
      : undefined;

    await this.prisma.auditLog.create({
      data: {
        actorType: entry.actorType,
        actorId: entry.actorId,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId,
        outcome: entry.outcome,
        requestId: entry.requestId,
        ipAddressMasked: entry.ipAddressMasked,
        metadataJson: safeMetadata,
      },
    });
  }

  async listLogs(page: number, pageSize: number) {
    const [items, totalItems] = await Promise.all([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.auditLog.count(),
    ]);

    return {
      items,
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    };
  }
}

@ApiTags('Audit Logs')
@ApiBearerAuth()
@Controller('audit-logs')
@UseGuards(CorporateAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @RequirePermissions('security:audit_logs:read')
  async list(
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: { page: number; pageSize: number },
  ) {
    const result = await this.auditService.listLogs(query.page, query.pageSize);
    return okResponse(result.items, { pagination: result.pagination });
  }
}

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
