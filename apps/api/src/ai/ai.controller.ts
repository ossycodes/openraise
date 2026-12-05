import {
  Body,
  Controller,
  Header,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from '@openraise/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AiService } from './ai.service.js';

const schema = z
  .object({ updateId: z.string().trim().min(1).max(100).optional() })
  .strict();

const storySchema = z
  .object({
    who: z.string().trim().min(1).max(500),
    what: z.string().trim().min(1).max(1500),
    amount: z.string().trim().min(1).max(100),
    purpose: z.string().trim().min(1).max(1000),
    currency: z.enum(SUPPORTED_CURRENCIES),
  })
  .strict();
@Controller('ai')
export class AiController {
  constructor(private ai: AiService) {}
  @Post('campaigns/:id/social-posts')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  generate(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(schema)) body: z.infer<typeof schema>,
  ) {
    return this.ai.socialPosts(user, id, body.updateId);
  }

  @Post('story')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  story(
    @Body(new ZodValidationPipe(storySchema)) body: z.infer<typeof storySchema>,
  ) {
    return this.ai.storyDraft(body);
  }
}
