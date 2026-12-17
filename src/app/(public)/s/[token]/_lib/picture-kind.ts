import type { SignatureKind } from "./signing-model";

// The picture a field type takes: "signature" for a signature box, "initials" for an initials box, null for every other type.
export function pictureKind(type: string): SignatureKind | null {
  if (type === "SIGNATURE") return "signature";
  if (type === "INITIALS") return "initials";
  return null;
}
