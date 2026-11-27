import type { CredentialSummary } from "./credential-types";

// The restore notices about credentials, links and secrets.
export function credentialNotices(summary: CredentialSummary): string[] {
  const notices = [
    "Agent tokens, the Score connection, tool switches and connector keys were not rolled back: a token revoked since the backup stays revoked, and current connector keys were kept.",
  ];
  if (summary.keptAdded > 0) {
    notices.push(summary.keptAdded + " agent tokens, tool switches or Score connections that only exist in the backup were added back revoked, switched off or disconnected. Create new ones where needed.");
  }
  if (summary.carried > 0) {
    notices.push(summary.carried + " client links, signing links, connectors or Score triggers kept the state they have now (a link cancelled, expired, replaced or voided since the backup stays that way).");
  }
  if (summary.voided > 0) {
    notices.push(summary.voided + " client links, signing links, connectors or Score triggers that no longer exist came back expired, voided or disabled, so they cannot be used. Send or enable them again where needed.");
  }
  return notices;
}
