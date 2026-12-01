import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The fields of a Word document that Oakportal holds no record of and so printed blank (a shareholder's address, say), from its
// generation record. Plain tags such as "shareholder.address"; empty for any other document.
export async function loadLeftBlank(ctx: Ctx, documentId: string): Promise<string[]> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({
    where: { generatedDocumentId: documentId },
    orderBy: { createdAt: "desc" },
    select: { validationDiagnostics: true },
  });
  const diagnostics = item?.validationDiagnostics;
  const blank = diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics) ? (diagnostics as { blank?: unknown }).blank : null;
  return Array.isArray(blank) ? blank.filter((tag): tag is string => typeof tag === "string") : [];
}
