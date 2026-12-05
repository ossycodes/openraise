import {
  Body,
  Controller,
  Header,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AiService } from './ai.service.js';

const schema = z
  .object({ updateId: z.string().trim().min(1).max(100).optional() })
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
}
