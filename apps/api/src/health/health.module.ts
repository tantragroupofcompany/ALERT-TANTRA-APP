import { Controller, Get, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BRAND } from '@alert-tantra/shared';
import { EnvService } from '../config/config.module';
import { PrismaService } from '../prisma/prisma.module';
import { okResponse } from '../common/http';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly env: EnvService,
  ) {}

  @Get()
  liveness() {
    return okResponse({
      status: 'ok',
      service: BRAND.name,
      version: this.env.values.APP_VERSION,
      environment: this.env.values.NODE_ENV,
      liveBankIntegrationsEnabled: this.env.values.BANK_LIVE_INTEGRATIONS_ENABLED,
      aaFrameworkEnabled: this.env.values.AA_FRAMEWORK_ENABLED,
      milestone: 'PART_9_SECURITY_AUDIT',
    });
  }

  @Get('ready')
  async readiness() {
    const db = await this.prisma.checkConnection();
    return okResponse({
      status: db.connected ? 'ready' : 'degraded',
      checks: {
        database: db,
      },
    });
  }
}

@Module({
  controllers: [HealthController],
})
export class HealthModule {}
