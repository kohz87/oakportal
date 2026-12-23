import { isRecord } from "@/lib/db/is-record";
import { pageLetterSchema, type PageLetter } from "./page-letter";

// The font and spacing a template or live document has of its own, or null: it then has the default.
export function pageLetterOf(doc: unknown): PageLetter | null {
  const attrs = isRecord(doc) && isRecord(doc.attrs) ? doc.attrs : null;
  return pageLetterSchema.safeParse(attrs?.page).data ?? null;
}
