import { escapeHtml } from "@/lib/templates/escape-html";
import { isMaskedId } from "@/lib/templates/is-masked-id";
import { listPrintedIds } from "./list-printed-ids";
import type { LiveDocument } from "./live-document";

// Whose ID numbers the printed page shows with dots instead of in full (idKey, each once): whoever printed it could not read them, or no record
// holds the whole number. Such a page is no document to sign.
export function findMaskedIds(live: LiveDocument, html: string): string[] {
  return [...new Set(listPrintedIds(live).filter(({ value }) => isMaskedId(value) && html.includes(escapeHtml(value))).map((one) => one.idKey))];
}
