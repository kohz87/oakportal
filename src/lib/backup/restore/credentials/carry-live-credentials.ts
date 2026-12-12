import type { BackupRow } from "../restore-types";
import { carryClientRequest } from "./carry-client-request";
import { carryConnector } from "./carry-connector";
import { carryContactFormLink } from "./carry-contact-form-link";
import { carryFormDraft } from "./carry-form-draft";
import { carryScoreTrigger } from "./carry-score-trigger";
import { carrySigningRecipient } from "./carry-signing-recipient";
import type { CarryRows, CredentialCounts, LiveCredentials } from "./credential-types";

const CARRIERS: Record<string, CarryRows> = {
  ClientRequest: carryClientRequest,
  FormDraft: carryFormDraft,
  ContactFormLink: carryContactFormLink,
  EsigningEnvelopeRecipient: carrySigningRecipient,
  Connector: carryConnector,
  ScoreTrigger: carryScoreTrigger,
};

// Before the backup's rows go in: puts the live revoked, cancelled, expired and rotated state of every link, access code and
// secret onto the backup's rows, and makes the ones that do not exist now unusable. Changes the rows in place.
export function carryLiveCredentials(
  rows: Record<string, BackupRow[]>,
  live: LiveCredentials,
  nowIso: string,
  userId: string | null,
): CredentialCounts {
  const total: CredentialCounts = { carried: 0, voided: 0 };
  for (const [model, carry] of Object.entries(CARRIERS)) {
    const counts = carry(rows[model] ?? [], live.get(model) ?? new Map(), nowIso, userId, { rows, live });
    total.carried += counts.carried;
    total.voided += counts.voided;
  }
  return total;
}
