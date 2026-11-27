-- Resending a signing link is its own envelope event, so it shows in the audit trail without counting toward the automatic reminder cap.
ALTER TYPE "EsigningEnvelopeEventAction" ADD VALUE 'LINK_RESENT';
