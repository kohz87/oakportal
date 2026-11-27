import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { updateFinancialSchema } from "@/server/vault/financial/financial-input-schemas";
import { getFinancialExtraction } from "@/server/vault/financial/get-financial-extraction";
import { loadLiveDocument } from "@/server/vault/financial/load-live-document";
import { staleReadingError } from "@/server/vault/financial/stale-reading-error";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { formValue } from "./form-value";
import { readingFormValues, type ReadingFormValues } from "./reading-form-values";
import { readingValuesChanged } from "./reading-values-changed";

export interface ExtractedReadingPlan extends ReadingFormValues {
  documentId: string;
  // The updatedAt the form was loaded with (null: there was no reading yet).
  expectedUpdatedAt: string | null;
}

// Decides, before anything is written, whether the Extracted form changes the reading, and checks it can be saved:
// the typed values are compared with the values the form LOADED with (not with the database now), the loaded version
// stamp goes on as the stamp to check, and an approved, stale or BizFile reading is refused here. Null when the form
// has no reading section (the marker field is missing) or nothing in it changed.
export async function planExtractedReading(ctx: Ctx, documentId: string, formData: FormData): Promise<ExtractedReadingPlan | null> {
  if (!formData.has("readingUpdatedAt")) return null;
  if (ctx.actor !== "person") throw new ValidationError("Only a signed-in person can correct a reading here.");
  assertPersonWrite(ctx);
  const typed = readingFormValues(formData, "");
  if (!readingValuesChanged(typed, readingFormValues(formData, "loaded"))) return null;
  const expectedUpdatedAt = formValue(formData, "readingUpdatedAt");
  parseOrThrow(updateFinancialSchema, { documentId, expectedUpdatedAt, ...typed });
  const current = await getFinancialExtraction(ctx, { documentId });
  if (current?.reviewStatus === "APPROVED") throw new ConflictError("This reading is approved and cannot be changed.");
  if ((current ? current.updatedAt : null) !== expectedUpdatedAt) throw staleReadingError();
  if (!current && (await loadLiveDocument(getScopedDb(ctx), documentId)).subCategory === "BIZFILE") {
    throw new ValidationError("A BizFile has no financial reading. Its details are read in the intake inbox.");
  }
  return { documentId, expectedUpdatedAt, ...typed };
}
