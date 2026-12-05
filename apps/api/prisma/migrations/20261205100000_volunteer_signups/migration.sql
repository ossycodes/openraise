CREATE TYPE "VolunteerOpportunityStatus" AS ENUM ('OPEN', 'CLOSED');

CREATE TABLE "VolunteerOpportunity" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "date" DATE NOT NULL,
    "location" TEXT NOT NULL,
    "slots" INTEGER NOT NULL,
    "status" "VolunteerOpportunityStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,
    CONSTRAINT "VolunteerOpportunity_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "VolunteerOpportunity_slots_check" CHECK ("slots" >= 1 AND "slots" <= 1000)
);

CREATE TABLE "VolunteerSignup" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "message" TEXT NOT NULL DEFAULT '',
    "consentedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VolunteerSignup_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VolunteerOpportunity_organisationId_status_date_idx"
ON "VolunteerOpportunity"("organisationId", "status", "date");

CREATE UNIQUE INDEX "VolunteerSignup_opportunityId_email_key"
ON "VolunteerSignup"("opportunityId", "email");

CREATE INDEX "VolunteerSignup_opportunityId_createdAt_idx"
ON "VolunteerSignup"("opportunityId", "createdAt");

ALTER TABLE "VolunteerOpportunity"
ADD CONSTRAINT "VolunteerOpportunity_organisationId_fkey"
FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "VolunteerSignup"
ADD CONSTRAINT "VolunteerSignup_opportunityId_fkey"
FOREIGN KEY ("opportunityId") REFERENCES "VolunteerOpportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
