import { MAX_EMAIL_LENGTH } from "./mailbox-sync-constants";

// A lower-case address of one Graph recipient, or null when it has none or is not plausible as an address.
export function addressOf(entry: { emailAddress?: { address?: string | null } | null } | null | undefined): string | null {
  const raw = entry?.emailAddress?.address;
  if (typeof raw !== "string") return null;
  const address = raw.replaceAll("\u0000", "").trim().toLowerCase();
  return address.includes("@") && address.length <= MAX_EMAIL_LENGTH ? address : null;
}
