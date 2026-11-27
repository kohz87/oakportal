-- A staff "Send reminder" is its own envelope event, so it shows in the audit trail without counting toward the automatic reminder cap.
ALTER TYPE "EsigningEnvelopeEventAction" ADD VALUE 'MANUAL_REMINDER_SENT';
