import { Controller, Get, Module, Post, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { okResponse } from '../common/http';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
@UseGuards(CustomerAuthGuard)
export class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  async listMyPayments(@Req() req: { customer: CustomerPrincipal }) {
    const payments = await this.prisma.payment.findMany({
      where: { userId: req.customer.sub },
      include: { refunds: true },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse(payments);
  }

  @Post('orders')
  createOrder() {
    throw new ServiceUnavailableException({
      code: 'PAYMENT_GATEWAY_NOT_ACTIVE',
      message: 'Real payment processing is intentionally disabled in Part 1 foundation.',
    });
  }
}

@Module({
  controllers: [PaymentsController],
})
export class PaymentsModule {}
