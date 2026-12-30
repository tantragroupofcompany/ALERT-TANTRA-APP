import { Controller, Get, Module, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { paginationQuerySchema } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@ApiTags('Transactions & Events')
@ApiBearerAuth()
@Controller('transactions')
@UseGuards(CustomerAuthGuard)
export class TransactionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: { page: number; pageSize: number },
  ) {
    const [items, totalItems] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId: req.customer.sub },
        orderBy: { occurredAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        select: {
          id: true,
          direction: true,
          amountPaise: true,
          currency: true,
          maskedAccountRef: true,
          sourceType: true,
          isBankVerified: true,
          isDemoData: true,
          description: true,
          occurredAt: true,
          bank: { select: { code: true, shortName: true } },
          paymentApplication: { select: { code: true, name: true } },
        },
      }),
      this.prisma.transaction.count({ where: { userId: req.customer.sub } }),
    ]);

    return okResponse(
      items.map((tx) => ({
        ...tx,
        amountPaise: tx.amountPaise.toString(),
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
}

@Module({
  controllers: [TransactionsController],
})
export class TransactionsModule {}
