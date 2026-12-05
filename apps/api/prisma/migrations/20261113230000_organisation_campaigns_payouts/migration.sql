ALTER TABLE "Campaign" ADD COLUMN "organisationId" TEXT;
ALTER TABLE "BankAccount" ADD COLUMN "organisationId" TEXT;
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "Campaign_organisationId_status_idx" ON "Campaign"("organisationId", "status");
CREATE INDEX "BankAccount_organisationId_removedAt_idx" ON "BankAccount"("organisationId", "removedAt");
-- Ownership cannot be reassigned through later application or database updates.
CREATE FUNCTION prevent_organisation_reassignment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD."organisationId" IS DISTINCT FROM NEW."organisationId" THEN
   RAISE EXCEPTION 'Organisation ownership is immutable';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER campaign_organisation_immutable BEFORE UPDATE ON "Campaign" FOR EACH ROW EXECUTE FUNCTION prevent_organisation_reassignment();
CREATE TRIGGER bank_organisation_immutable BEFORE UPDATE ON "BankAccount" FOR EACH ROW EXECUTE FUNCTION prevent_organisation_reassignment();
