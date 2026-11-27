import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { findImportRecord } from "../record/find-import-record";
import { importGate } from "../record/import-gate";
import { confirmedRunInputSchema } from "../run/run-schemas";
import { startTrackedRun, type RunStart } from "../run/start-tracked-run";
import { verifyStoredFile } from "../run/verify-stored-file";

export const IMPORT_CONFIRMATION_WORD = "IMPORT";

// Starts the real import in the background. Needs a preview with no blockers, the file still in place, and the word IMPORT.
export async function startOakcloudImport(ctx: Ctx, input: unknown): Promise<RunStart> {
  await assertOakcloudImportAccess(ctx);
  const parsed = confirmedRunInputSchema.safeParse(input);
  if (!parsed.success) throw new ValidationError("Type the password for this backup.", { password: ["Type the password."] });
  if (parsed.data.confirmation !== IMPORT_CONFIRMATION_WORD) {
    throw new ValidationError("Type " + IMPORT_CONFIRMATION_WORD + " in capitals to confirm.", { confirmation: ["Type IMPORT."] });
  }
  const record = await findImportRecord(parsed.data.importId);
  if (!record) throw new NotFoundError("That import does not exist.");
  const gate = importGate(record);
  if (!gate.ok) throw new ValidationError(gate.reason);
  await verifyStoredFile(record);
  return startTrackedRun({
    ctx,
    record,
    password: parsed.data.password,
    dryRun: false,
    from: ["PREVIEWED", "DONE", "FAILED"],
    startAction: IMPORT_AUDIT.importStarted,
    startSummary: "Started the import of an Oakcloud backup into every workspace in it.",
  });
}
