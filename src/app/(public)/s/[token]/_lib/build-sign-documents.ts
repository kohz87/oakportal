import type { SigningDocumentView } from "@/server/esigning/public/load-signing-session";
import { orderSignerFields } from "./order-signer-fields";
import type { SignDocument, SignField } from "./signing-model";

// The signer's documents as the page draws them. Fields come in reading order; a date shows today's date, which the server
// writes when the signer finishes.
export function buildSignDocuments(
  documents: SigningDocumentView[],
  fileUrl: (documentId: string) => string,
  today: string,
): SignDocument[] {
  const entries = orderSignerFields(documents);
  return documents.map((doc) => {
    const byId = new Map(doc.fields.map((field) => [field.id, field] as const));
    const fields: SignField[] = entries.flatMap((entry) => {
      const field = entry.documentId === doc.id ? byId.get(entry.id) : undefined;
      if (!field) return [];
      return [
        {
          id: field.id,
          documentId: doc.id,
          documentName: doc.fileName,
          type: field.type,
          page: field.pageNumber,
          x: field.xPercent,
          y: field.yPercent,
          width: field.widthPercent,
          height: field.heightPercent,
          name: entry.name,
          required: field.required,
          value: field.type === "DATE_SIGNED" ? today : (field.value ?? ""),
        },
      ];
    });
    return { id: doc.id, name: doc.fileName, pageCount: doc.pageCount, fileUrl: fileUrl(doc.id), fields };
  });
}
