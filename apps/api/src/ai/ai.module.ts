import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import { AI_PROVIDER } from './ai-provider.js';
import { createAiProvider } from './ai.providers.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    {
      provide: AI_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        createAiProvider({
          AI_PROVIDER: config.get('AI_PROVIDER'),
          AI_API_KEY: config.get('AI_API_KEY'),
          AI_MODEL: config.get('AI_MODEL'),
          AI_BASE_URL: config.get('AI_BASE_URL'),
        }),
    },
  ],
})
export class AiModule {}
