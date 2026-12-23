import type { SignatureAttrs, SignatureField } from "@/lib/templates/sections/oak-node-schemas";

const LINE = "_".repeat(30);

export type SignatureLine = { field: SignatureField | "role"; text: string; fill: string };

// The lines of a signature block, for the paper and for the editors alike: text prints as it is, fill is the part somebody writes on. Signing
// has two empty lines of room above it, unless it has a place of its own. name: who signs, blank when nobody is known; role: what they sign as, already filled in.
export function signatureLines({ fields, place }: Pick<SignatureAttrs, "fields" | "place">, name: string, role: string): SignatureLine[] {
  const lines: SignatureLine[] = [
    { field: "signature", text: "", fill: place?.line.content?.[0]?.text ?? "\n\n" + LINE },
    { field: "name", text: name || "Name: ", fill: name ? "" : LINE },
    { field: "role", text: role, fill: "" },
    { field: "date", text: "Date: ", fill: LINE },
  ];
  return lines.filter(({ field }) => (field === "role" ? role.trim() !== "" : fields.includes(field)));
}
