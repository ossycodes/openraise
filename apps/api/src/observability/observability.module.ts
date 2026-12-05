import {
  Global,
  MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ObservabilityController } from './observability.controller.js';
import { RequestIdMiddleware } from './request-id.middleware.js';
import { RequestMetrics } from './request-metrics.js';
import { StructuredLogger } from './structured-logger.js';
import { RateLimitModule } from '../rate-limit/rate-limit.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Global()
@Module({
  imports: [PrismaModule, RateLimitModule],
  controllers: [ObservabilityController],
  providers: [RequestMetrics, StructuredLogger, RequestIdMiddleware],
  exports: [RequestMetrics, StructuredLogger],
})
export class ObservabilityModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
