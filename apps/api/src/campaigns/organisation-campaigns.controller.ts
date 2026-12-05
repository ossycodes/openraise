import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  createCampaignSchema,
  type CreateCampaignInput,
} from './campaigns.schemas.js';
import { CampaignsService } from './campaigns.service.js';

@Controller('organisations/:id/campaigns')
export class OrganisationCampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(201)
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createCampaignSchema))
    body: CreateCampaignInput,
  ) {
    return this.campaigns.create(user, body, id);
  }

  @Get()
  list(@Param('id') id: string) {
    return this.campaigns.listOrganisationPublic(id);
  }
}
