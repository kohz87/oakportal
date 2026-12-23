import { isRecord } from "@/lib/db/is-record";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { ownMarginsSchema } from "./page-margins-schema";

// The page margins a template or live document has of its own, or null: it then has the workspace's.
export function ownMarginsOf(doc: unknown): PageMargins | null {
  const attrs = isRecord(doc) && isRecord(doc.attrs) ? doc.attrs : null;
  return ownMarginsSchema.safeParse(attrs?.margins).data ?? null;
}
