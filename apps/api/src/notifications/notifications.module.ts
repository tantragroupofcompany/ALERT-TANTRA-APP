import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type {
  NotificationDeliveryRequest,
  NotificationDeliveryResult,
  NotificationProviderAdapter,
} from '@alert-tantra/shared';
import {
  notificationQuerySchema,
  registerNotificationDeviceSchema,
  rotateDeviceTokenSchema,
  updateNotificationPreferencesSchema,
  type NotificationQuery,
  type RegisterNotificationDeviceInput,
  type RotateDeviceTokenInput,
  type UpdateNotificationPreferencesInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import {
  CorporateAuthGuard,
  CorporatePrincipal,
  CryptoService,
  CustomerAuthGuard,
  CustomerPrincipal,
  RequirePermissions,
} from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';
import {
  ApnsPushProvider,
  EmailNotificationProvider,
  FcmPushProvider,
  SmsAlertProvider,
} from './providers';
import { NotificationEngineService } from './notification-engine.service';

@Injectable()
export class PlaceholderPushNotificationAdapter implements NotificationProviderAdapter {
  readonly channel = 'PUSH_FCM' as const;
  readonly integrationStatus = 'NOT_CONFIGURED' as const;

  async send(_request: NotificationDeliveryRequest): Promise<NotificationDeliveryResult> {
    return {
      status: 'SKIPPED_NOT_CONFIGURED',
      failureReason: 'FCM/APNs credentials are not configured yet.',
    };
  }
}

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(CustomerAuthGuard)
export class NotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
  ) {}

  @Get()
  async list(
    @Req() req: { customer: CustomerPrincipal },
    @Query(new ZodValidationPipe(notificationQuerySchema)) query: NotificationQuery,
  ) {
    const where = {
      userId: req.customer.sub,
      ...(query.category ? { category: query.category } : {}),
      ...(query.unreadOnly ? { readAt: null } : {}),
      ...(query.fromDate || query.toDate
        ? {
            createdAt: {
              ...(query.fromDate ? { gte: new Date(query.fromDate) } : {}),
              ...(query.toDate ? { lte: new Date(query.toDate) } : {}),
            },
          }
        : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' as const } },
              { body: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.notification.count({ where }),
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

  @Get('unread-count')
  async unreadCount(@Req() req: { customer: CustomerPrincipal }) {
    const count = await this.prisma.notification.count({
      where: { userId: req.customer.sub, readAt: null },
    });
    return okResponse({ unreadCount: count });
  }

  @Get('delivery-status/:id')
  async deliveryStatus(
    @Req() req: { customer: CustomerPrincipal },
    @Param('id') id: string,
  ) {
    const item = await this.prisma.notification.findFirst({
      where: { id, userId: req.customer.sub },
      select: {
        id: true,
        deliveryStatus: true,
        trustLabel: true,
        isBankVerified: true,
        readAt: true,
        deliveryLogs: { orderBy: { loggedAt: 'desc' } },
      },
    });
    if (!item) {
      throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    }
    return okResponse(item);
  }

  @Get(':id')
  async getOne(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    const item = await this.prisma.notification.findFirst({
      where: { id, userId: req.customer.sub },
      include: { deliveryLogs: { orderBy: { loggedAt: 'desc' } } },
    });
    if (!item) {
      throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    }
    return okResponse(item);
  }

  @Patch(':notificationId/read')
  async markRead(
    @Req() req: { customer: CustomerPrincipal },
    @Param('notificationId') notificationId: string,
  ) {
    const existing = await this.prisma.notification.findFirst({
      where: { id: notificationId, userId: req.customer.sub },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    }
    const now = new Date();
    await this.prisma.notification.update({
      where: { id: existing.id },
      data: { readAt: now },
    });
    await this.prisma.notificationReadReceipt.upsert({
      where: {
        notificationId_userId: { notificationId: existing.id, userId: req.customer.sub },
      },
      update: { readAt: now },
      create: { notificationId: existing.id, userId: req.customer.sub, readAt: now },
    });
    return okResponse({ markedRead: true, readAt: now.toISOString() });
  }

  @Post('read-all')
  @HttpCode(HttpStatus.OK)
  async markAllRead(@Req() req: { customer: CustomerPrincipal }) {
    const result = await this.prisma.notification.updateMany({
      where: { userId: req.customer.sub, readAt: null },
      data: { readAt: new Date() },
    });
    return okResponse({ markedCount: result.count });
  }

  @Delete(':id')
  async deleteNotification(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    const existing = await this.prisma.notification.findFirst({
      where: { id, userId: req.customer.sub },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    }
    await this.prisma.notification.delete({ where: { id: existing.id } });
    return okResponse({ deleted: true });
  }

  @Post('devices/register')
  async registerDevice(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(registerNotificationDeviceSchema)) body: RegisterNotificationDeviceInput,
  ) {
    const tokenHash = this.crypto.hashToken(body.pushToken);
    const device = await this.prisma.notificationDevice.upsert({
      where: { tokenHash },
      update: {
        userId: req.customer.sub,
        platform: body.platform,
        provider: body.provider,
        permissionGranted: body.permissionGranted,
        appVersion: body.appVersion,
        isActive: true,
        invalidReason: null,
        revokedAt: null,
        lastRefreshedAt: new Date(),
      },
      create: {
        userId: req.customer.sub,
        platform: body.platform,
        provider: body.provider,
        tokenHash,
        permissionGranted: body.permissionGranted,
        appVersion: body.appVersion,
      },
      select: {
        id: true,
        platform: true,
        provider: true,
        permissionGranted: true,
        isActive: true,
        lastRefreshedAt: true,
      },
    });
    return okResponse(device);
  }

  @Patch('devices/token')
  async rotateToken(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(rotateDeviceTokenSchema)) body: RotateDeviceTokenInput,
  ) {
    const existing = await this.prisma.notificationDevice.findFirst({
      where: { id: body.deviceId, userId: req.customer.sub },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'DEVICE_NOT_FOUND', message: 'Notification device not found.' });
    }
    const newHash = this.crypto.hashToken(body.newPushToken);
    const updated = await this.prisma.notificationDevice.update({
      where: { id: existing.id },
      data: {
        tokenHash: newHash,
        ...(body.permissionGranted !== undefined ? { permissionGranted: body.permissionGranted } : {}),
        isActive: true,
        invalidReason: null,
        lastRefreshedAt: new Date(),
      },
      select: { id: true, platform: true, permissionGranted: true, isActive: true, lastRefreshedAt: true },
    });
    return okResponse(updated);
  }

  @Delete('devices/:id')
  async removeDevice(@Req() req: { customer: CustomerPrincipal }, @Param('id') id: string) {
    const existing = await this.prisma.notificationDevice.findFirst({
      where: { id, userId: req.customer.sub },
    });
    if (!existing) {
      throw new NotFoundException({ code: 'DEVICE_NOT_FOUND', message: 'Notification device not found.' });
    }
    await this.prisma.notificationDevice.update({
      where: { id: existing.id },
      data: { isActive: false, revokedAt: new Date() },
    });
    return okResponse({ removed: true });
  }
}

@ApiTags('Notification Preferences')
@ApiBearerAuth()
@Controller('notification-preferences')
@UseGuards(CustomerAuthGuard)
export class NotificationPreferencesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@Req() req: { customer: CustomerPrincipal }) {
    const prefs = await this.prisma.notificationPreference.findUnique({
      where: { userId: req.customer.sub },
    });
    return okResponse(
      prefs ?? {
        debitEnabled: true,
        creditEnabled: true,
        securityEnabled: true,
        bankAccountEnabled: true,
        consentEnabled: true,
        subscriptionEnabled: true,
        pushEnabled: true,
        smsEnabled: false,
        emailEnabled: false,
        soundEnabled: true,
        vibrationEnabled: true,
        sensitivePreviewEnabled: false,
        language: 'en',
      },
    );
  }

  @Patch()
  async update(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(updateNotificationPreferencesSchema))
    body: UpdateNotificationPreferencesInput,
  ) {
    const updated = await this.prisma.notificationPreference.upsert({
      where: { userId: req.customer.sub },
      update: body,
      create: { userId: req.customer.sub, ...body },
    });
    return okResponse(updated);
  }
}

@ApiTags('Admin Notification Monitoring')
@ApiBearerAuth()
@Controller('admin/notifications')
@UseGuards(CorporateAuthGuard)
export class AdminNotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly engine: NotificationEngineService,
    private readonly audit: AuditService,
  ) {}

  @Get('overview')
  @RequirePermissions('ops:notifications:metrics_read')
  async overview() {
    const [total, queued, accepted, failed, retryPending] = await Promise.all([
      this.prisma.notification.count(),
      this.prisma.notification.count({ where: { deliveryStatus: 'QUEUED' } }),
      this.prisma.notification.count({ where: { deliveryStatus: 'PROVIDER_ACCEPTED' } }),
      this.prisma.notification.count({ where: { deliveryStatus: 'FAILED' } }),
      this.prisma.notification.count({ where: { deliveryStatus: 'RETRY_PENDING' } }),
    ]);
    return okResponse({ total, queued, accepted, failed, retryPending });
  }

  @Get('failures')
  @RequirePermissions('ops:notifications:metrics_read')
  async failures() {
    return okResponse(
      await this.prisma.notificationFailure.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    );
  }

  @Get('provider-health')
  @RequirePermissions('ops:notifications:metrics_read')
  providerHealth() {
    return okResponse(this.engine.getProviderHealth());
  }

  @Post('retry/:id')
  @RequirePermissions('ops:notifications:metrics_read')
  async retry(@Req() req: { employee: CorporatePrincipal }, @Param('id') id: string) {
    const existing = await this.prisma.notification.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException({ code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' });
    }
    await this.prisma.notification.update({
      where: { id },
      data: { deliveryStatus: 'RETRY_PENDING' },
    });
    await this.audit.log({
      actorType: 'EMPLOYEE',
      actorId: req.employee.sub,
      action: 'NOTIFICATION_RETRY_REQUESTED',
      resourceType: 'Notification',
      resourceId: id,
      outcome: 'SUCCESS',
    });
    return okResponse({ queuedForRetry: true, notificationId: id });
  }
}

@Module({
  controllers: [
    NotificationsController,
    NotificationPreferencesController,
    AdminNotificationsController,
  ],
  providers: [
    PlaceholderPushNotificationAdapter,
    FcmPushProvider,
    ApnsPushProvider,
    EmailNotificationProvider,
    SmsAlertProvider,
    NotificationEngineService,
  ],
  exports: [PlaceholderPushNotificationAdapter, NotificationEngineService],
})
export class NotificationsModule {}
