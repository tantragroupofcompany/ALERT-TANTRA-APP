import { Body, Controller, Get, Module, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  cancelSubscriptionSchema,
  createSubscriptionCheckoutSchema,
  renewSubscriptionSchema,
  verifySubscriptionPaymentSchema,
  type CancelSubscriptionInput,
  type CreateSubscriptionCheckoutInput,
  type RenewSubscriptionInput,
  type VerifySubscriptionPaymentInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { PaymentProviderRegistry } from '../payments/payment-providers';
import { ZodValidationPipe, okResponse } from '../common/http';
import { SubscriptionLifecycleService } from './subscription-lifecycle.service';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: SubscriptionLifecycleService,
  ) {}

  @Get('plans')
  async listPlans() {
    return okResponse(await this.lifecycle.getAvailablePlans());
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async getMySubscription(@Req() req: { customer: CustomerPrincipal }) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { userId: req.customer.sub },
      include: { plan: true, mandates: true, invoices: true },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse({ subscription });
  }

  @Get('history')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async history(@Req() req: { customer: CustomerPrincipal }) {
    const items = await this.prisma.subscription.findMany({
      where: { userId: req.customer.sub },
      include: { plan: true, auditLogs: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse(items);
  }

  @Get('invoices')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async invoices(@Req() req: { customer: CustomerPrincipal }) {
    const items = await this.prisma.subscriptionInvoice.findMany({
      where: { subscription: { userId: req.customer.sub } },
      orderBy: { issuedAt: 'desc' },
    });
    return okResponse(items);
  }

  @Post('checkout')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async checkout(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(createSubscriptionCheckoutSchema)) body: CreateSubscriptionCheckoutInput,
  ) {
    return okResponse(await this.lifecycle.createCheckout(req.customer.sub, body));
  }

  @Post('verify-payment')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async verifyPayment(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(verifySubscriptionPaymentSchema)) body: VerifySubscriptionPaymentInput,
  ) {
    return okResponse(await this.lifecycle.verifyPayment(req.customer.sub, body));
  }

  @Post('cancel')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async cancel(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(cancelSubscriptionSchema)) body: CancelSubscriptionInput,
  ) {
    return okResponse(await this.lifecycle.cancelSubscription(req.customer.sub, body));
  }

  @Post('renew')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async renew(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(renewSubscriptionSchema)) body: RenewSubscriptionInput,
  ) {
    return okResponse(await this.lifecycle.renewSubscription(req.customer.sub, body));
  }
}

@Module({
  controllers: [SubscriptionsController],
  providers: [PaymentProviderRegistry, SubscriptionLifecycleService],
  exports: [SubscriptionLifecycleService, PaymentProviderRegistry],
})
export class SubscriptionsModule {}
