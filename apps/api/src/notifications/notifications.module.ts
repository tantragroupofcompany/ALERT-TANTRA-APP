import { Controller, Get, Injectable, Module, Param, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type {
  NotificationDeliveryRequest,
  NotificationDeliveryResult,
  NotificationProviderAdapter,
} from '@alert-tantra/shared';
import { paginationQuerySchema } from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@Injectable()
export class PlaceholderPushNotificationAdapter implements NotificationProviderAdapter {
  readonly channel = 'PUSH_FCM' as const;
  readonly integrationStatus = 'NOT_CONFIGURED' as const;

  async send(_request: NotificationDeliveryRequest): Promise<NotificationDeliveryResult> {
    return {
      status: 'SKIPPED_NOT_CONFIGURED',
      failureReason: 'FCM/APNs credentials are not configured in Part 1 foundation.',
    };
  }
}

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(CustomerAuthGuard)
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: { page: number; pageSize: number },
  ) {
    const [items, totalItems] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId: req.customer.sub },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.notification.count({ where: { userId: req.customer.sub } }),
    ]);

    return okResponse(items, {
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
      },
    });
  }

  @Patch(':notificationId/read')
  async markRead(
    @Req() req: { customer: CustomerPrincipal },
    @Param('notificationId') notificationId: string,
  ) {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, userId: req.customer.sub },
      data: { readAt: new Date() },
    });
    return okResponse({ markedRead: true });
  }
}

@Module({
  controllers: [NotificationsController],
  providers: [PlaceholderPushNotificationAdapter],
  exports: [PlaceholderPushNotificationAdapter],
})
export class NotificationsModule {}
