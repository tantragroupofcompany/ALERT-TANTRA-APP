import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { BRAND } from '@alert-tantra/shared';
import { AppModule } from './app.module';
import { EnvService } from './config/config.module';
import { SafeExceptionFilter } from './common/http';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const env = app.get(EnvService);
  const logger = new Logger('Bootstrap');

  app.setGlobalPrefix(env.values.API_PREFIX);
  app.use(
    helmet({
      contentSecurityPolicy: env.values.NODE_ENV === 'production' ? undefined : false,
      hsts: env.values.NODE_ENV === 'production',
    }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
  });
  app.useGlobalFilters(new SafeExceptionFilter());

  if (env.values.NODE_ENV !== 'production') {
    const swaggerConfig = new DocumentBuilder()
      .setTitle(`${BRAND.name} API`)
      .setDescription(`${BRAND.positioning} — Part 1 Foundation API (${BRAND.apiVersion})`)
      .setVersion(env.values.APP_VERSION)
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(env.values.API_PORT);
  logger.log(`${BRAND.name} API listening on port ${env.values.API_PORT}/${env.values.API_PREFIX}`);
}

void bootstrap();
