import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  opportunityInputSchema,
  opportunityStatusSchema,
  signupInputSchema,
  type OpportunityInput,
  type SignupInput,
} from './volunteers.schemas.js';
import { VolunteersService } from './volunteers.service.js';

@Controller()
export class VolunteersController {
  constructor(private readonly volunteers: VolunteersService) {}

  @Get('organisations/:slug/volunteer-opportunities')
  @Header('Cache-Control', 'no-store')
  publicList(@Param('slug') slug: string) {
    return this.volunteers.publicList(slug);
  }

  @Get('organisations/:id/volunteer-opportunities/manage')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  manage(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.volunteers.manage(user, id);
  }

  @Post('organisations/:id/volunteer-opportunities')
  @UseGuards(JwtAuthGuard)
  @HttpCode(201)
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(opportunityInputSchema))
    body: OpportunityInput,
  ) {
    return this.volunteers.create(user, id, body);
  }

  @Patch('volunteer-opportunities/:id')
  @UseGuards(JwtAuthGuard)
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(opportunityStatusSchema))
    body: { status: 'OPEN' | 'CLOSED' },
  ) {
    return this.volunteers.setStatus(user, id, body.status);
  }

  @Post('volunteer-opportunities/:id/signups')
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  signup(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(signupInputSchema)) body: SignupInput,
  ) {
    return this.volunteers.signup(id, body);
  }
}
