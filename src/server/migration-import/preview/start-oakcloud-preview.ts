import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { assertOakcloudImportAccess } from "../access/assert-oakcloud-import-access";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import { findImportRecord } from "../record/find-import-record";
import { previewGateReason } from "../record/preview-gate-reason";
import { parseRunInput } from "../run/parse-run-input";
import { startTrackedRun, type RunStart } from "../run/start-tracked-run";

// Starts a preview (dry run) of one import in the background. The password is used for this run only.
export async function startOakcloudPreview(ctx: Ctx, input: unknown): Promise<RunStart> {
  await assertOakcloudImportAccess(ctx);
  const parsed = parseRunInput(input);
  const record = await findImportRecord(parsed.importId);
  if (!record) throw new NotFoundError("That import does not exist.");
  const reason = previewGateReason(record);
  if (reason !== null) throw new ValidationError(reason);
  return startTrackedRun({
    ctx,
    record,
    password: parsed.password,
    dryRun: true,
    from: ["UPLOADED", "PREVIEWED", "FAILED"],
    startAction: IMPORT_AUDIT.previewStarted,
    startSummary: "Started a preview of an Oakcloud backup.",
  });
}
