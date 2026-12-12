import type { NextSigners } from "@/server/esigning/next-signers";

// "3 still to sign" for a parallel envelope; "Next: Ken Lim (opened) and Mei Ling Tan" for the next signers.
export function nextSignersText(next: NextSigners): string {
  if (next.kind === "pending") return next.count + " still to sign";
  const names = next.signers.map((signer) => signer.name + (signer.opened ? " (opened)" : ""));
  const joined = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : (names[0] ?? "");
  return "Next: " + joined;
}
