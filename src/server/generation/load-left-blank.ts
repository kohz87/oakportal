import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hideContactKeys } from "./sources/hide-contact-keys";

// The details of people a document prints nothing for, because they are empty (a shareholder's address, say), from its generation record: names such as "shareholder.address", those of a contact only for somebody who may read
// contacts. They never keep it from being finalised.
export async function loadLeftBlank(ctx: Ctx, documentId: string): Promise<string[]> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { id: true, validationDiagnostics: true },
  });
  const diagnostics = item?.validationDiagnostics;
  const blank = diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics) ? (diagnostics as { blank?: unknown }).blank : null;
  return item && Array.isArray(blank) ? hideContactKeys(ctx, { itemId: item.id, missing: blank.filter((tag): tag is string => typeof tag === "string") }) : [];
}
