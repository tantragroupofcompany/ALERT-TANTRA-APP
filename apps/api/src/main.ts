import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { BRAND } from '@alert-tantra/shared';
import { AppModule } from './app.module';
import { EnvService } from './config/config.module';
import { SafeExceptionFilter } from './common/http';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const env = app.get(EnvService);
  const logger = new Logger('Bootstrap');

  // Hide Express fingerprint and enforce strict request body limits (SEC-001)
  app.disable('x-powered-by');
  app.useBodyParser('json', { limit: '1mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '1mb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = req.header('x-request-id') ?? randomUUID();
    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  });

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

  await app.listen(env.values.API_PORT, '0.0.0.0');
  logger.log(`${BRAND.name} API listening on 0.0.0.0:${env.values.API_PORT}/${env.values.API_PREFIX}`);
}

void bootstrap();
