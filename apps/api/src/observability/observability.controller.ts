import {
  Controller,
  Get,
  Header,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RateLimitStore } from '../rate-limit/rate-limit.store.js';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { RequestMetrics } from './request-metrics.js';
import { StructuredLogger } from './structured-logger.js';

@Controller('health')
export class ObservabilityController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    private readonly metrics: RequestMetrics,
    private readonly rateLimits: RateLimitStore,
    private readonly logger: StructuredLogger,
  ) {}

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  async ready(): Promise<{ status: 'ready' }> {
    try {
      await Promise.all([
        this.prisma.$queryRaw`SELECT 1`,
        ...(this.config.get('RATE_LIMIT_ENABLED')
          ? [this.rateLimits.ping()]
          : []),
      ]);
      return { status: 'ready' };
    } catch {
      this.metrics.increment('readiness.failure');
      this.logger.error({ event: 'health.readiness.failure' }, 'Health');
      throw new ServiceUnavailableException('Dependencies unavailable');
    }
  }

  @Get('metrics')
  @Header('Cache-Control', 'no-store')
  metricsSnapshot() {
    return this.metrics.snapshot();
  }
}
