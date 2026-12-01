import { collectGeneratedAssets } from "@/server/migration-import/template-files/collect-generated-assets";

// True for a document imported from Oakcloud as a Word file: its record says it is an OAKDOC document and names the file. Editing the text
// clears the record's engine, so an edited document is no longer one.
export function isImportedWordDocument(doc: { id: string; contentJson: unknown; metadata: unknown }): boolean {
  const json = doc.contentJson;
  if (typeof json !== "object" || json === null || Array.isArray(json)) return false;
  return (json as { documentEngine?: unknown }).documentEngine === "OAKDOC" && collectGeneratedAssets(doc.id, doc.metadata).length > 0;
}
