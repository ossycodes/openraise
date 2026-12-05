import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation, PrismaService } from '../prisma/prisma.service.js';
import { OrganisationAccess } from '../organisation-access/organisation-access.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import type { OpportunityInput, SignupInput } from './volunteers.schemas.js';

const today = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return new Date(`${values.year}-${values.month}-${values.day}T00:00:00.000Z`);
};

@Injectable()
export class VolunteersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: OrganisationAccess,
  ) {}

  async publicList(slug: string) {
    const organisation = await this.prisma.organisation.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!organisation) throw new NotFoundException('Organisation not found');
    const rows = await this.prisma.volunteerOpportunity.findMany({
      where: {
        organisationId: organisation.id,
        status: 'OPEN',
        date: { gte: today() },
      },
      include: { _count: { select: { signups: true } } },
      orderBy: [{ date: 'asc' }, { createdAt: 'desc' }],
    });
    return rows
      .filter((row) => row._count.signups < row.slots)
      .map(({ _count, ...row }) => ({
        id: row.id,
        role: row.role,
        description: row.description,
        date: row.date.toISOString().slice(0, 10),
        location: row.location,
        slots: row.slots,
        spotsRemaining: row.slots - _count.signups,
      }));
  }

  async manage(user: AuthUser, organisationId: string) {
    await this.access.member(user.id, organisationId, 'edit');
    const rows = await this.prisma.volunteerOpportunity.findMany({
      where: { organisationId },
      include: { signups: { orderBy: { createdAt: 'desc' } } },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
    return rows.map((row) => ({
      id: row.id,
      role: row.role,
      description: row.description,
      date: row.date.toISOString().slice(0, 10),
      location: row.location,
      slots: row.slots,
      status: row.status,
      signups: row.signups.map((signup) => ({
        id: signup.id,
        name: signup.name,
        email: signup.email,
        phone: signup.phone,
        message: signup.message,
        createdAt: signup.createdAt.toISOString(),
      })),
    }));
  }

  async create(
    user: AuthUser,
    organisationId: string,
    input: OpportunityInput,
  ) {
    const date = new Date(`${input.date}T00:00:00.000Z`);
    if (date < today())
      throw new BadRequestException('Choose today or a future date');
    return this.prisma.$transaction(async (tx) => {
      await this.access.lockOrganisation(tx, organisationId);
      await this.access.member(user.id, organisationId, 'edit', tx);
      return tx.volunteerOpportunity.create({
        data: {
          organisationId,
          role: input.role,
          description: input.description,
          date,
          location: input.location,
          slots: input.slots,
        },
        select: { id: true },
      });
    });
  }

  async setStatus(
    user: AuthUser,
    opportunityId: string,
    status: 'OPEN' | 'CLOSED',
  ) {
    const opportunity = await this.prisma.volunteerOpportunity.findUnique({
      where: { id: opportunityId },
      select: { organisationId: true },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');
    await this.prisma.$transaction(async (tx) => {
      await this.access.lockOrganisation(tx, opportunity.organisationId);
      await this.access.member(user.id, opportunity.organisationId, 'edit', tx);
      await tx.volunteerOpportunity.update({
        where: { id: opportunityId },
        data: { status },
      });
    });
    return { updated: true };
  }

  async signup(opportunityId: string, input: SignupInput) {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "VolunteerOpportunity" WHERE "id" = ${opportunityId} FOR UPDATE`;
        const opportunity = await tx.volunteerOpportunity.findUnique({
          where: { id: opportunityId },
          select: { id: true, status: true, date: true, slots: true },
        });
        if (
          !opportunity ||
          opportunity.status !== 'OPEN' ||
          opportunity.date < today()
        )
          throw new NotFoundException('Opportunity not found');
        const existing = await tx.volunteerSignup.findUnique({
          where: {
            opportunityId_email: { opportunityId, email: input.email },
          },
          select: { id: true },
        });
        if (existing) return;
        const count = await tx.volunteerSignup.count({
          where: { opportunityId },
        });
        if (count >= opportunity.slots)
          throw new ConflictException('This opportunity is full');
        await tx.volunteerSignup.create({
          data: {
            opportunityId,
            name: input.name,
            email: input.email,
            phone: input.phone ?? null,
            message: input.message,
          },
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { received: true };
      throw error;
    }
    return { received: true };
  }
}
