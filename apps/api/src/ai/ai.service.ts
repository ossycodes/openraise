import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  BadGatewayException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { OrganisationAccess } from '../organisation-access/organisation-access.service.js';
import {
  AiProviderError,
  AI_PROVIDER,
  type AiProvider,
} from './ai-provider.js';
import type { StoryInput } from './ai-provider.js';
import type { Env } from '../config/env.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AiService {
  constructor(
    private prisma: PrismaService,
    private access: OrganisationAccess,
    private config: ConfigService<Env, true>,
    @Inject(AI_PROVIDER) private provider: AiProvider | null,
  ) {}
  async socialPosts(user: AuthUser, id: string, updateId?: string) {
    const campaign = await this.access.campaign(user, id, 'edit');
    if (!['ACTIVE', 'PAUSED', 'ENDED'].includes(campaign.status))
      throw new ForbiddenException(
        'Publish the campaign before generating social posts',
      );
    if (!this.provider)
      throw new ServiceUnavailableException('AI drafts are not configured');
    const update = updateId
      ? await this.prisma.campaignUpdate.findFirst({
          where: { id: updateId, campaignId: id, hiddenAt: null },
          select: { title: true, body: true },
        })
      : null;
    if (updateId && !update)
      throw new NotFoundException('Campaign update not found');
    let drafts;
    try {
      drafts = await this.provider.socialPosts({
        title: campaign.title,
        summary: campaign.summary,
        story: campaign.story,
        ...(update ? { update } : {}),
      });
    } catch (error) {
      if (error instanceof AiProviderError) {
        if (error.code === 'http-error' && error.status && error.status < 500)
          throw new BadGatewayException('The AI provider rejected the request');
        throw new ServiceUnavailableException(
          'The AI provider is temporarily unavailable',
        );
      }
      throw error;
    }
    const link = `${this.config.get('WEB_URL').replace(/\/$/, '')}/campaigns/${campaign.slug}`;
    const appendLink = (text: string, limit: number) => {
      const suffix = `\n\n${link}`;
      const available = Math.max(0, limit - Array.from(suffix).length);
      const body = Array.from(text).slice(0, available).join('').trimEnd();
      return `${body}${suffix}`;
    };
    return {
      x: appendLink(drafts.x, 280),
      whatsapp: appendLink(drafts.whatsapp, 1000),
      instagram: appendLink(drafts.instagram, 2200),
      facebook: appendLink(drafts.facebook, 1000),
    };
  }

  async storyDraft(input: StoryInput) {
    if (!this.provider)
      throw new ServiceUnavailableException('AI drafts are not configured');
    try {
      return await this.provider.storyDraft(input);
    } catch (error) {
      if (error instanceof AiProviderError) {
        if (error.code === 'http-error' && error.status && error.status < 500)
          throw new BadGatewayException('The AI provider rejected the request');
        throw new ServiceUnavailableException(
          'The AI provider is temporarily unavailable',
        );
      }
      throw error;
    }
  }
}
