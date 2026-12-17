import { createHash } from "node:crypto";

// Which saved pictures were the ones signed with: the SHA-256 of the submitted, normalised PNG equals the saved one's.
// The server decides this, so a browser cannot claim a saved picture it did not use.
export function savedPictureFlags(
  specimen: { signature: { sha256: string } | null; initials: { sha256: string } | null },
  submitted: { signature: Uint8Array | null; initials: Uint8Array | null },
): { savedSignature?: true; savedInitials?: true } {
  const flags: { savedSignature?: true; savedInitials?: true } = {};
  const signatureHash = submitted.signature ? createHash("sha256").update(submitted.signature).digest("hex") : null;
  const initialsHash = submitted.initials ? createHash("sha256").update(submitted.initials).digest("hex") : null;
  if (specimen.signature && signatureHash === specimen.signature.sha256) flags.savedSignature = true;
  if (specimen.initials && initialsHash === specimen.initials.sha256) flags.savedInitials = true;
  return flags;
}
