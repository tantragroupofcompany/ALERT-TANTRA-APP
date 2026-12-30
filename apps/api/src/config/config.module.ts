import { Global, Injectable, Module } from '@nestjs/common';
import { AppEnv, validateEnv } from './env.validation';

@Injectable()
export class EnvService {
  readonly values: AppEnv;

  constructor() {
    this.values = validateEnv(process.env);
  }

  get corsOrigins(): string[] {
    return this.values.CORS_ALLOWED_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
}

@Global()
@Module({
  providers: [EnvService],
  exports: [EnvService],
})
export class AppConfigModule {}
