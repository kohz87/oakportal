import type { SpecimenKind } from "./schemas";

// The column that holds the file of each kind.
export function specimenField(kind: SpecimenKind): "signatureFileId" | "initialsFileId" {
  return kind === "signature" ? "signatureFileId" : "initialsFileId";
}
