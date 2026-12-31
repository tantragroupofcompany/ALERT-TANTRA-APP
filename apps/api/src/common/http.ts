import {
  BadRequestException,
  PipeTransform,
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodSchema, ZodTypeDef } from 'zod';
import { redactSensitiveData } from '@alert-tantra/shared';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodSchema<T, ZodTypeDef, unknown>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      const details = parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`,
      );
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details,
      });
    }
    return parsed.data;
  }
}

@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(SafeExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();
    const requestId = req.header('x-request-id');

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'An unexpected error occurred.';
    let details: string[] | Record<string, unknown> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
        code = HttpStatus[status] ?? 'HTTP_ERROR';
      } else if (body && typeof body === 'object') {
        const obj = body as Record<string, unknown>;
        code = typeof obj.code === 'string' ? obj.code : HttpStatus[status] ?? 'HTTP_ERROR';
        message =
          typeof obj.message === 'string'
            ? obj.message
            : Array.isArray(obj.message)
              ? 'Request validation failed.'
              : message;
        if (Array.isArray(obj.details)) {
          details = obj.details as string[];
        } else if (Array.isArray(obj.message)) {
          details = obj.message as string[];
        }
      }
    } else {
      // Never leak stack traces or raw database errors to clients
      this.logger.error(
        JSON.stringify(
          redactSensitiveData({
            requestId,
            method: req.method,
            path: req.path,
            errorName: exception instanceof Error ? exception.name : 'UnknownError',
            errorMessage: exception instanceof Error ? exception.message : String(exception),
          }),
        ),
      );
    }

    res.status(status).json({
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
      meta: {
        ...(requestId ? { requestId } : {}),
        timestamp: new Date().toISOString(),
      },
    });
  }
}

export function okResponse<T>(
  data: T,
  meta?: {
    requestId?: string;
    pagination?: { page: number; pageSize: number; totalItems: number; totalPages: number };
  },
) {
  return {
    success: true as const,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...(meta?.requestId ? { requestId: meta.requestId } : {}),
      ...(meta?.pagination ? { pagination: meta.pagination } : {}),
    },
  };
}
