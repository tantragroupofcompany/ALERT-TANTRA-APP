import { Controller, Get, Module, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { okResponse } from '../common/http';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('plans')
  async listPlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      orderBy: { pricePaise: 'asc' },
    });
    return okResponse({
      plans,
      billingActive: false,
      note: 'Subscription billing is inactive in Part 1. No customers are charged.',
    });
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(CustomerAuthGuard)
  async getMySubscription(@Req() req: { customer: CustomerPrincipal }) {
    const subscription = await this.prisma.subscription.findFirst({
      where: { userId: req.customer.sub },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    });
    return okResponse({
      subscription,
      billingActive: false,
    });
  }
}

@Module({
  controllers: [SubscriptionsController],
})
export class SubscriptionsModule {}
