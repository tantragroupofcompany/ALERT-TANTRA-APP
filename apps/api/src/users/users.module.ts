import {
  Body,
  Controller,
  Delete,
  Get,
  Module,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  maskEmail,
  maskMobileNumber,
  registerDeviceSchema,
  updateAlertPreferencesSchema,
  updateProfileSchema,
  type RegisterDeviceInput,
  type UpdateAlertPreferencesInput,
  type UpdateProfileInput,
} from '@alert-tantra/shared';
import { PrismaService } from '../prisma/prisma.module';
import { CryptoService, CustomerAuthGuard, CustomerPrincipal } from '../security/security.module';
import { AuditService } from '../audit/audit.module';
import { ZodValidationPipe, okResponse } from '../common/http';

@ApiTags('Customer Profile & Devices')
@ApiBearerAuth()
@Controller('users')
@UseGuards(CustomerAuthGuard)
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: CryptoService,
    private readonly audit: AuditService,
  ) {}

  @Get('me')
  async getMe(@Req() req: { customer: CustomerPrincipal }) {
    const user = await this.prisma.user.findUnique({
      where: { id: req.customer.sub },
      include: { profile: true, alertPreferences: true },
    });
    if (!user) return okResponse(null);
    return okResponse({
      id: user.id,
      status: user.status,
      mobileMasked: maskMobileNumber(user.mobileNumber),
      emailMasked: user.email ? maskEmail(user.email) : null,
      profile: user.profile,
      alertPreferences: user.alertPreferences,
      mobileVerifiedAt: user.mobileVerifiedAt,
      lastLoginAt: user.lastLoginAt,
    });
  }

  @Patch('me/profile')
  async updateProfile(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    const updated = await this.prisma.userProfile.update({
      where: { userId: req.customer.sub },
      data: {
        ...(body.fullName ? { fullName: body.fullName } : {}),
        ...(body.preferredLanguage ? { preferredLanguage: body.preferredLanguage } : {}),
        ...(body.timezone ? { timezone: body.timezone } : {}),
      },
    });
    return okResponse(updated);
  }

  @Patch('me/alert-preferences')
  async updatePreferences(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(updateAlertPreferencesSchema)) body: UpdateAlertPreferencesInput,
  ) {
    const prefs = await this.prisma.alertPreference.upsert({
      where: { userId: req.customer.sub },
      update: body,
      create: { userId: req.customer.sub, ...body },
    });
    return okResponse(prefs);
  }

  @Get('me/devices')
  async listDevices(@Req() req: { customer: CustomerPrincipal }) {
    const devices = await this.prisma.userDevice.findMany({
      where: { userId: req.customer.sub },
      orderBy: { lastSeenAt: 'desc' },
      select: {
        id: true,
        deviceName: true,
        platform: true,
        osVersion: true,
        appVersion: true,
        androidListenerAuthorized: true,
        isTrusted: true,
        isActive: true,
        lastSeenAt: true,
        revokedAt: true,
      },
    });
    return okResponse(devices);
  }

  @Post('me/devices')
  async registerDevice(
    @Req() req: { customer: CustomerPrincipal },
    @Body(new ZodValidationPipe(registerDeviceSchema)) body: RegisterDeviceInput,
  ) {
    const fingerprintHash = this.crypto.hashToken(body.deviceFingerprint);
    const device = await this.prisma.userDevice.upsert({
      where: {
        userId_deviceFingerprintHash: {
          userId: req.customer.sub,
          deviceFingerprintHash: fingerprintHash,
        },
      },
      update: {
        deviceName: body.deviceName,
        osVersion: body.osVersion,
        appVersion: body.appVersion,
        pushToken: body.pushToken,
        isActive: true,
        revokedAt: null,
        lastSeenAt: new Date(),
      },
      create: {
        userId: req.customer.sub,
        deviceFingerprintHash: fingerprintHash,
        deviceName: body.deviceName,
        platform: body.platform,
        osVersion: body.osVersion,
        appVersion: body.appVersion,
        pushToken: body.pushToken,
      },
      select: {
        id: true,
        deviceName: true,
        platform: true,
        isActive: true,
        lastSeenAt: true,
      },
    });

    await this.audit.log({
      actorType: 'CUSTOMER',
      actorId: req.customer.sub,
      action: 'CUSTOMER_DEVICE_REGISTERED',
      resourceType: 'UserDevice',
      resourceId: device.id,
      outcome: 'SUCCESS',
      metadata: { platform: device.platform },
    });

    return okResponse(device);
  }

  @Delete('me/devices/:deviceId')
  async revokeDevice(
    @Req() req: { customer: CustomerPrincipal },
    @Param('deviceId') deviceId: string,
  ) {
    await this.prisma.userDevice.updateMany({
      where: { id: deviceId, userId: req.customer.sub },
      data: { isActive: false, revokedAt: new Date(), pushToken: null },
    });
    return okResponse({ revoked: true });
  }
}

@Module({
  controllers: [UsersController],
})
export class UsersModule {}
