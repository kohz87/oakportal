import type { SigningDocumentView } from "@/server/esigning/public/load-signing-session";
import { sortSignerFields } from "@/lib/esigning-fields/sort-signer-fields";
import { signFieldLabel } from "./sign-field-label";

export interface SignerFieldEntry {
  id: string;
  type: string;
  documentId: string;
  documentName: string;
  page: number;
  name: string;
  where: string;
}

// Every field the signer must complete, in the order they read them: document order, then page, top to bottom, left to right.
// Fields that share a name on the same page are numbered " 1", " 2", ... so each one can be told apart.
export function orderSignerFields(documents: SigningDocumentView[]): SignerFieldEntry[] {
  return documents.flatMap((doc) => {
    const sorted = sortSignerFields(doc.fields);
    const base = sorted.map((field) => signFieldLabel(field.type, field.label));
    const count = new Map<string, number>();
    sorted.forEach((field, i) => {
      const key = field.pageNumber + "\u0000" + base[i];
      count.set(key, (count.get(key) ?? 0) + 1);
    });
    const seen = new Map<string, number>();
    return sorted.map((field, i) => {
      const key = field.pageNumber + "\u0000" + base[i];
      const shared = (count.get(key) ?? 0) > 1;
      const ordinal = (seen.get(key) ?? 0) + 1;
      seen.set(key, ordinal);
      return {
        id: field.id,
        type: field.type,
        documentId: doc.id,
        documentName: doc.fileName,
        page: field.pageNumber,
        name: shared ? base[i] + " " + ordinal : base[i]!,
        where: "Page " + field.pageNumber,
      };
    });
  });
}
