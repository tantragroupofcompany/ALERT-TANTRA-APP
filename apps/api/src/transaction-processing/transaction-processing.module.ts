import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  reviewExceptionSchema,
  runReconciliationSchema,
  type ReviewExceptionInput,
  type RunReconciliationInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import {
  CorporateAuthGuard,
  CorporatePrincipal,
  RequirePermissions,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async runReconciliation(actorId: string, input: RunReconciliationInput) {
    const start = new Date(input.windowStartIso);
    const end = new Date(input.windowEndIso);

    const [receivedEventCount, processedCount, duplicateCount, unmatchedCount, failedCount] =
      await Promise.all([
        this.prisma.transactionEvent.count({
          where: { receivedAt: { gte: start, lte: end } },
        }),
        this.prisma.transaction.count({
          where: { createdAt: { gte: start, lte: end }, processingStatus: 'PROCESSED' },
        }),
        this.prisma.transactionDuplicateRecord.count({
          where: { detectedAt: { gte: start, lte: end } },
        }),
        this.prisma.unmatchedTransactionEvent.count({
          where: { createdAt: { gte: start, lte: end } },
        }),
        this.prisma.transactionProcessingJob.count({
          where: { createdAt: { gte: start, lte: end }, status: 'FAILED' },
        }),
      ]);

    const accountedFor = processedCount + duplicateCount + unmatchedCount + failedCount;
    const providerBase = input.providerReportedCount ?? receivedEventCount;
    const discrepancyCount = Math.abs(providerBase - accountedFor);

    // NEVER fabricate transactions to make counts match!
    const recon = await this.prisma.transactionReconciliation.create({
      data: {
        partnerCode: input.partnerCode,
        windowStart: start,
        windowEnd: end,
        providerReportedCount: input.providerReportedCount,
        receivedEventCount,
        processedCount,
        duplicateCount,
        unmatchedCount,
        failedCount,
        discrepancyCount,
        status: discrepancyCount === 0 ? 'BALANCED' : 'DISCREPANCY_REVIEW_REQUIRED',
        runBy: actorId,
      },
    });

    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId,
      action: 'TRANSACTION_RECONCILIATION_RUN',
      resourceType: 'TransactionReconciliation',
      resourceId: recon.id,
      outcome: 'SUCCESS',
      metadata: { discrepancyCount, status: recon.status },
    });

    return recon;
  }

  async reviewException(employeeId: string, id: string, input: ReviewExceptionInput) {
    const existing = await this.prisma.transactionException.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({
        code: 'EXCEPTION_NOT_FOUND',
        message: 'Transaction exception not found.',
      });
    }

    const updated = await this.prisma.transactionException.update({
      where: { id },
      data: {
        status: input.resolution,
        resolutionNote: input.notes,
        reviewedBy: employeeId,
        reviewedAt: new Date(),
      },
    });

    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: employeeId,
      action: 'TRANSACTION_EXCEPTION_REVIEWED',
      resourceType: 'TransactionException',
      resourceId: id,
      outcome: 'SUCCESS',
      metadata: { resolution: input.resolution },
    });

    return updated;
  }
}

@ApiTags('Transaction Processing & Reconciliation')
@ApiBearerAuth()
@Controller('transaction-processing')
@UseGuards(CorporateAuthGuard)
export class TransactionProcessingController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('status')
  @RequirePermissions('tech:webhooks:read_redacted')
  async status() {
    const [events, transactions, jobsFailed, openExceptions] = await Promise.all([
      this.prisma.transactionEvent.count(),
      this.prisma.transaction.count(),
      this.prisma.transactionProcessingJob.count({ where: { status: 'FAILED' } }),
      this.prisma.transactionException.count({ where: { status: 'OPEN' } }),
    ]);
    return okResponse({ events, transactions, jobsFailed, openExceptions });
  }

  @Get('jobs')
  @RequirePermissions('tech:webhooks:read_redacted')
  async jobs() {
    return okResponse(
      await this.prisma.transactionProcessingJob.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { errors: true },
      }),
    );
  }

  @Get('exceptions')
  @RequirePermissions('tech:webhooks:read_redacted')
  async exceptions() {
    return okResponse(
      await this.prisma.transactionException.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    );
  }
}

@ApiTags('Reconciliation')
@ApiBearerAuth()
@Controller('reconciliation')
@UseGuards(CorporateAuthGuard)
export class ReconciliationController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly service: ReconciliationService,
  ) {}

  @Get()
  @RequirePermissions('governance:reports:read')
  async list() {
    return okResponse(
      await this.prisma.transactionReconciliation.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    );
  }

  @Get(':id')
  @RequirePermissions('governance:reports:read')
  async getById(@Param('id') id: string) {
    const rec = await this.prisma.transactionReconciliation.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!rec) {
      throw new NotFoundException({
        code: 'RECONCILIATION_NOT_FOUND',
        message: 'Reconciliation report not found.',
      });
    }
    return okResponse(rec);
  }

  @Post('run')
  @RequirePermissions('ops:partners:read')
  async run(
    @Req() req: { employee: CorporatePrincipal },
    @Body(new ZodValidationPipe(runReconciliationSchema)) body: RunReconciliationInput,
  ) {
    return okResponse(await this.service.runReconciliation(req.employee.sub, body));
  }
}

@ApiTags('Admin Transaction Exceptions')
@ApiBearerAuth()
@Controller('admin/transaction-exceptions')
@UseGuards(CorporateAuthGuard)
export class AdminTransactionExceptionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly service: ReconciliationService,
  ) {}

  @Get()
  @RequirePermissions('security:audit_logs:read')
  async list() {
    return okResponse(
      await this.prisma.transactionException.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    );
  }

  @Get(':id')
  @RequirePermissions('security:audit_logs:read')
  async getOne(@Param('id') id: string) {
    const rec = await this.prisma.transactionException.findUnique({ where: { id } });
    if (!rec) {
      throw new NotFoundException({
        code: 'EXCEPTION_NOT_FOUND',
        message: 'Transaction exception not found.',
      });
    }
    return okResponse(rec);
  }

  @Post(':id/review')
  @RequirePermissions('security:audit_logs:read')
  async review(
    @Req() req: { employee: CorporatePrincipal },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewExceptionSchema)) body: ReviewExceptionInput,
  ) {
    return okResponse(await this.service.reviewException(req.employee.sub, id, body));
  }
}

@Module({
  controllers: [
    TransactionProcessingController,
    ReconciliationController,
    AdminTransactionExceptionsController,
  ],
  providers: [ReconciliationService],
  exports: [ReconciliationService],
})
export class TransactionProcessingModule {}
