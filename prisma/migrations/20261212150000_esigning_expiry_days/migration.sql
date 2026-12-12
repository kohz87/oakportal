-- Expiry as a number of days, counted from the moment of sending (existing rows keep their fixed date).
ALTER TABLE "EsigningEnvelope" ADD COLUMN "expiryDays" INTEGER;

-- Envelope events: the reminder before expiry, and the outcome of an email about the envelope.
ALTER TYPE "EsigningEnvelopeEventAction" ADD VALUE 'EXPIRY_REMINDER_SENT';
ALTER TYPE "EsigningEnvelopeEventAction" ADD VALUE 'EMAIL_SENT';
ALTER TYPE "EsigningEnvelopeEventAction" ADD VALUE 'EMAIL_FAILED';
