import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import type {
  Campaign,
  OrganisationRole,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
export type Capability = 'view' | 'edit' | 'money';
export const EDITORS: OrganisationRole[] = ['OWNER', 'ADMIN', 'EDITOR'];
export const FINANCE: OrganisationRole[] = ['OWNER', 'ADMIN', 'FINANCE'];
type Scope = Pick<Campaign, 'ownerId' | 'organisationId'>;
@Injectable()
export class OrganisationAccess {
  constructor(private readonly prisma: PrismaService) {}
  async member(
    userId: string,
    organisationId: string,
    capability: Capability = 'view',
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const member = await tx.organisationMember.findUnique({
      where: { organisationId_userId: { organisationId, userId } },
    });
    if (!member) throw new NotFoundException('Organisation not found');
    const roles =
      capability === 'edit' ? EDITORS : capability === 'money' ? FINANCE : null;
    if (roles && !roles.includes(member.role))
      throw new ForbiddenException(
        capability === 'money'
          ? 'Your organisation role does not allow money operations'
          : 'Your organisation role does not allow campaign editing',
      );
    return member;
  }
  where(userId: string): Prisma.CampaignWhereInput {
    return {
      OR: [
        { organisationId: null, ownerId: userId },
        { organisation: { members: { some: { userId } } } },
      ],
    };
  }
  async assert(
    user: AuthUser,
    campaign: Scope,
    capability: Capability = 'view',
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    if (campaign.organisationId)
      return this.member(user.id, campaign.organisationId, capability, tx);
    if (campaign.ownerId !== user.id)
      throw new NotFoundException('Campaign not found');
    return null;
  }
  async campaign(
    user: AuthUser,
    id: string,
    capability: Capability = 'view',
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const row = await tx.campaign.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Campaign not found');
    await this.assert(user, row, capability, tx);
    return row;
  }
  /** Team changes lock the organisation FOR UPDATE. Keep this lock through the mutation. */
  async lockOrganisation(
    tx: Prisma.TransactionClient,
    id: string,
    exclusive = false,
  ) {
    if (exclusive)
      await tx.$queryRaw`SELECT "id" FROM "Organisation" WHERE "id" = ${id} FOR UPDATE`;
    else
      await tx.$queryRaw`SELECT "id" FROM "Organisation" WHERE "id" = ${id} FOR SHARE`;
  }
  async lockCampaign(tx: Prisma.TransactionClient, id: string) {
    const scope = await tx.campaign.findUnique({
      where: { id },
      select: { organisationId: true },
    });
    if (!scope) throw new NotFoundException('Campaign not found');
    if (scope.organisationId)
      await this.lockOrganisation(tx, scope.organisationId);
    await tx.$queryRaw`SELECT "id" FROM "Campaign" WHERE "id" = ${id} FOR UPDATE`;
    return tx.campaign.findUniqueOrThrow({ where: { id } });
  }
  async mutate<T>(
    user: AuthUser,
    id: string,
    capability: Capability,
    work: (tx: Prisma.TransactionClient, campaign: Campaign) => Promise<T>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const row = await this.lockCampaign(tx, id);
      await this.assert(user, row, capability, tx);
      return work(tx, row);
    });
  }
  async verifiedName(
    campaign: Scope,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    if (campaign.organisationId) {
      const row = await tx.organisationVerification.findFirst({
        where: { organisationId: campaign.organisationId, status: 'VERIFIED' },
        orderBy: { decidedAt: 'desc' },
        select: { verifiedName: true },
      });
      return row?.verifiedName ?? null;
    }
    const row = await tx.identityVerification.findFirst({
      where: { userId: campaign.ownerId, status: 'VERIFIED' },
      orderBy: { decidedAt: 'desc' },
      select: { verifiedName: true },
    });
    return row?.verifiedName ?? null;
  }
  async requireVerified(
    campaign: Scope,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<string> {
    const name = await this.verifiedName(campaign, tx);
    if (!name)
      throw new ForbiddenException({
        code: campaign.organisationId
          ? 'ORGANISATION_UNVERIFIED'
          : 'IDENTITY_UNVERIFIED',
        message: campaign.organisationId
          ? 'Verify the organisation before publishing or withdrawing'
          : 'Verify your identity before publishing or withdrawing',
      });
    return name;
  }
  async conflict(
    userId: string,
    campaign: Scope,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    return (
      campaign.ownerId === userId ||
      (!!campaign.organisationId &&
        !!(await tx.organisationMember.findUnique({
          where: {
            organisationId_userId: {
              organisationId: campaign.organisationId,
              userId,
            },
          },
        })))
    );
  }
  async permissions(user: AuthUser, campaign: Scope) {
    const role = campaign.organisationId
      ? (
          await this.prisma.organisationMember.findUnique({
            where: {
              organisationId_userId: {
                organisationId: campaign.organisationId,
                userId: user.id,
              },
            },
          })
        )?.role
      : null;
    return {
      canEdit: campaign.organisationId
        ? !!role && EDITORS.includes(role)
        : campaign.ownerId === user.id,
      canManageMoney: campaign.organisationId
        ? !!role && FINANCE.includes(role)
        : campaign.ownerId === user.id,
    };
  }
}
