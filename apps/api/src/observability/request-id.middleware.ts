import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { requestContext } from './request-context.js';
import { RequestMetrics } from './request-metrics.js';
import { StructuredLogger } from './structured-logger.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class RequestIdMiddleware {
  constructor(
    private readonly metrics: RequestMetrics,
    private readonly logger: StructuredLogger,
  ) {}

  use(request: Request, response: Response, next: NextFunction) {
    const incoming = request.header('x-request-id');
    const requestId =
      incoming && /^[a-zA-Z0-9_-]{1,64}$/.test(incoming)
        ? incoming
        : randomUUID();
    response.setHeader('X-Request-ID', requestId);
    const started = process.hrtime.bigint();
    requestContext.run({ requestId }, () => {
      response.once('finish', () => {
        const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
        this.metrics.recordHttp(request.method, response.statusCode, durationMs);
        this.logger.log({
          event: 'http.request',
          method: request.method,
          route: request.route?.path ?? 'unmatched',
          status: response.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        }, 'Http');
      });
      next();
    });
  }
}
