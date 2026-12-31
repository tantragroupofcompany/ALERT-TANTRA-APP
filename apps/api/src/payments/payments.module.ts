import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Module,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { okResponse } from '../common/http';
import { PaymentProviderRegistry } from './payment-providers';
import { SubscriptionLifecycleService } from '../subscriptions/subscription-lifecycle.service';

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providers: PaymentProviderRegistry,
    private readonly lifecycle: SubscriptionLifecycleService,
  ) {}

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async listMyPayments(@Req() req: { customer: CustomerPrincipal }) {
    const payments = await this.prisma.payment.findMany({
      where: { userId: req.customer.sub },
      include: { refunds: true },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse(payments);
  }

  @Get('providers')
  listProviders() {
    return okResponse({
      activeProvider: this.providers.providerCode,
      configured: this.providers.isConfigured,
      providers: this.providers.getProviderStatuses(),
    });
  }

  @Post('orders')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  createOrder() {
    if (!this.providers.isConfigured) {
      throw new ServiceUnavailableException({
        code: 'PAYMENT_GATEWAY_NOT_ACTIVE',
        message: 'Authorized payment gateway credentials are not configured yet.',
      });
    }
    return okResponse({ status: 'USE_SUBSCRIPTIONS_CHECKOUT_ENDPOINT' });
  }

  @Post('webhook')
  @HttpCode(HttpStatus.ACCEPTED)
  async webhook(
    @Headers('x-payment-signature') signatureHeader: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    return okResponse(
      await this.lifecycle.processWebhook(JSON.stringify(body ?? {}), signatureHeader, body),
    );
  }
}

@Module({
  controllers: [PaymentsController],
  providers: [PaymentProviderRegistry, SubscriptionLifecycleService],
  exports: [PaymentProviderRegistry],
})
export class PaymentsModule {}
