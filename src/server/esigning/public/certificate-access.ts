import { accessModeLabel } from "./access-mode-label";
import { signingAccess } from "../signing-access";

interface AccessEvent {
  action: string;
  recipientId: string | null;
  metadata: unknown;
}

// How this signer's signature was given, for the certificate. The signed event decides; a signer who only consented
// (no signed event yet) is read from the consent. Older events have no metadata, so they keep the old wording.
export function certificateAccess(
  events: readonly AccessEvent[],
  recipientId: string,
  requiresAccessCode: boolean,
): { accessLabel: string; signatureNote: string | null } {
  const mine = events.filter((event) => event.recipientId === recipientId);
  const signed = mine.find((event) => event.action === "SIGNED");
  const basis = signed ?? mine.find((event) => event.action === "CONSENTED");
  const access = signingAccess(basis?.metadata);
  const accessLabel = access.portal ? "Signed in to Oakportal" : accessModeLabel(requiresAccessCode);
  const applied = signed ? signingAccess(signed.metadata) : {};
  const signatureNote =
    applied.savedSignature && applied.savedInitials
      ? "Signature and initials: applied from saved signature"
      : applied.savedSignature
        ? "Signature: applied from saved signature"
        : applied.savedInitials
          ? "Initials: applied from saved signature"
          : null;
  return { accessLabel, signatureNote };
}
