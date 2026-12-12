-- Addresses that always get a copy of completed envelopes; new envelopes start with them in CC.
ALTER TABLE "Workspace" ADD COLUMN "esigningCcEmails" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- The files sent with a mail (name, stored file and size; never the bytes).
ALTER TABLE "OutboxEmail" ADD COLUMN "attachments" JSONB;

-- The reminder before expiry now works on its own, without "remind every". Envelopes already out, and
-- drafts, with regular reminders off never sent it, so it is switched off on them: nobody gets a mail that was not asked for.
UPDATE "EsigningEnvelope" SET "expiryWarningDays" = NULL
WHERE "reminderFrequencyDays" IS NULL AND "expiryWarningDays" IS NOT NULL AND "status" IN ('DRAFT', 'SENT', 'IN_PROGRESS');
