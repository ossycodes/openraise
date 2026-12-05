import { Global, Module } from '@nestjs/common';
import { OrganisationAccess } from './organisation-access.service.js';

@Global()
@Module({ providers: [OrganisationAccess], exports: [OrganisationAccess] })
export class OrganisationAccessModule {}
