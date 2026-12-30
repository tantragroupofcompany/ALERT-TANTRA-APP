import { Controller, Get, Module, NotFoundException, Param, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  formatPaiseToRupees,
  sumPaise,
  transactionFilterQuerySchema,
  transactionSummaryQuerySchema,
  type TransactionFilterQuery,
  type TransactionSummaryQuery,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';
import { TransactionProcessorService } from './transaction-processor.service';

@ApiTags('Transactions & Events')
@ApiBearerAuth()
@Controller('transactions')
@UseGuards(CustomerAuthGuard)
export class TransactionsController {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(userId: string, query: TransactionFilterQuery) {
    return {
      userId,
      ...(query.direction ? { direction: query.direction } : {}),
      ...(query.transactionType ? { transactionType: query.transactionType } : {}),
      ...(query.bankId ? { bankId: query.bankId } : {}),
      ...(query.linkedBankAccountId ? { linkedBankAccountId: query.linkedBankAccountId } : {}),
      ...(query.fromDate || query.toDate
        ? {
            occurredAt: {
              ...(query.fromDate ? { gte: new Date(query.fromDate) } : {}),
              ...(query.toDate ? { lte: new Date(query.toDate) } : {}),
            },
          }
        : {}),
      ...(query.minAmountPaise || query.maxAmountPaise
        ? {
            amountPaise: {
              ...(query.minAmountPaise ? { gte: BigInt(query.minAmountPaise) } : {}),
              ...(query.maxAmountPaise ? { lte: BigInt(query.maxAmountPaise) } : {}),
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { transactionRef: { contains: query.q, mode: 'insensitive' as const } },
              { upiReference: { contains: query.q, mode: 'insensitive' as const } },
              { merchantName: { contains: query.q, mode: 'insensitive' as const } },
              { description: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
  }

  private async queryTransactions(userId: string, query: TransactionFilterQuery) {
    const where = this.buildWhere(userId, query);
    const [items, totalItems] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { occurredAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          direction: true,
          amountPaise: true,
          currency: true,
          maskedAccountRef: true,
          transactionType: true,
          paymentChannel: true,
          transactionRef: true,
          upiReference: true,
          merchantName: true,
          sourceType: true,
          sourceVerification: true,
          processingStatus: true,
          isBankVerified: true,
          isDemoData: true,
          description: true,
          occurredAt: true,
          bank: { select: { code: true, shortName: true } },
          paymentApplication: { select: { code: true, name: true } },
        },
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return okResponse(
      items.map((tx) => ({
        ...tx,
        amountPaise: tx.amountPaise.toString(),
        amountFormatted: formatPaiseToRupees(tx.amountPaise),
      })),
      {
        pagination: {
          page: query.page,
          pageSize: query.pageSize,
          totalItems,
          totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
        },
      },
    );
  }

  @Get()
  list(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(transactionFilterQuerySchema)) query: TransactionFilterQuery,
  ) {
    return this.queryTransactions(req.customer.sub, query);
  }

  @Get('summary')
  async summary(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(transactionSummaryQuerySchema)) query: TransactionSummaryQuery,
  ) {
    const rows = await this.prisma.transaction.findMany({
      where: {
        userId: req.customer.sub,
        isDemoData: false, // Never mix demo and genuine transaction totals!
        ...(query.linkedBankAccountId ? { linkedBankAccountId: query.linkedBankAccountId } : {}),
        ...(query.fromDate || query.toDate
          ? {
              occurredAt: {
                ...(query.fromDate ? { gte: new Date(query.fromDate) } : {}),
                ...(query.toDate ? { lte: new Date(query.toDate) } : {}),
              },
            }
          : {}),
      },
      select: { direction: true, amountPaise: true, isBankVerified: true, processingStatus: true },
    });

    const debitTotal = sumPaise(
      rows.filter((r) => r.direction === 'DEBIT').map((r) => r.amountPaise),
    );
    const creditTotal = sumPaise(
      rows.filter((r) => r.direction === 'CREDIT').map((r) => r.amountPaise),
    );
    const verifiedCount = rows.filter((r) => r.isBankVerified).length;
    const pendingCount = rows.filter((r) => !r.isBankVerified).length;

    return okResponse({
      dateRange: {
        fromDate: query.fromDate ?? null,
        toDate: query.toDate ?? null,
      },
      transactionCount: rows.length,
      verifiedCount,
      pendingVerificationCount: pendingCount,
      totalDebitPaise: debitTotal.toString(),
      totalDebitFormatted: formatPaiseToRupees(debitTotal),
      totalCreditPaise: creditTotal.toString(),
      totalCreditFormatted: formatPaiseToRupees(creditTotal),
      excludesDemoData: true,
    });
  }

  @Get('debits')
  debits(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(transactionFilterQuerySchema)) query: TransactionFilterQuery,
  ) {
    return this.queryTransactions(req.customer.sub, { ...query, direction: 'DEBIT' });
  }

  @Get('credits')
  credits(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(transactionFilterQuerySchema)) query: TransactionFilterQuery,
  ) {
    return this.queryTransactions(req.customer.sub, { ...query, direction: 'CREDIT' });
  }

  @Get('search')
  search(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(transactionFilterQuerySchema)) query: TransactionFilterQuery,
  ) {
    return this.queryTransactions(req.customer.sub, query);
  }

  @Get(':id')
  async getById(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    const tx = await this.prisma.transaction.findFirst({
      where: { id, userId: req.customer.sub },
      include: {
        bank: { select: { code: true, name: true, shortName: true } },
        statusHistory: { orderBy: { changedAt: 'desc' } },
      },
    });
    if (!tx) {
      throw new NotFoundException({
        code: 'TRANSACTION_NOT_FOUND',
        message: 'Transaction not found.',
      });
    }
    return okResponse({
      ...tx,
      amountPaise: tx.amountPaise.toString(),
      amountFormatted: formatPaiseToRupees(tx.amountPaise),
    });
  }
}

@Module({
  controllers: [TransactionsController],
  providers: [TransactionProcessorService],
  exports: [TransactionProcessorService],
})
export class TransactionsModule {}
