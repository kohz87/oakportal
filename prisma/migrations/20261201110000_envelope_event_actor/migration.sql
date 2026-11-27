-- The staff member behind a staff-written envelope event, so the certificate folds edits by who did them.
ALTER TABLE "EsigningEnvelopeEvent" ADD COLUMN "actorUserId" TEXT;
