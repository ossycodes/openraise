import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';
import { StructuredLogger } from './observability/structured-logger.js';

async function bootstrap() {
  // rawBody: payment webhooks are verified against the exact bytes received.
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
    bufferLogs: true,
    logger: new StructuredLogger(),
  });
  const config = app.get(ConfigService<Env, true>);

  app.enableCors({
    origin: config.get('WEB_URL'),
    credentials: true,
    exposedHeaders: ['Retry-After'],
  });
  app.enableShutdownHooks();

  await app.listen(config.get('PORT'));
}

void bootstrap();
