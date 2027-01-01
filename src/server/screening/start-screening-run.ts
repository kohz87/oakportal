import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { rethrowUniqueConflict } from "@/server/contacts/rethrow-unique-conflict";
import { mayRecordScreening } from "@/server/contacts/screening/may-record-screening";
import { loadScreeningSubjects } from "./load-screening-subjects";
import { loadSentrowebSettings } from "./load-sentroweb-settings";
import { startScreeningRunSchema } from "./screening-run-schemas";

// Queues a check in Sentroweb of the chosen names, with what is searched as it is now. Admin only, and one at a time for each company or contact. runScreeningQueue does the work.
export async function startScreeningRun(ctx: Ctx, input: unknown): Promise<{ runId: string }> {
  if (!(await mayRecordScreening(ctx))) throw new PermissionError("Only an Admin can run a check.");
  const { target, keys, fuzzy } = parseOrThrow(startScreeningRunSchema, input);
  if (!(await loadSentrowebSettings(ctx))) throw new ConflictError("Sentroweb is not set up yet. Add the sign-in in Setup, Connectors.");
  const subjects = await loadScreeningSubjects(ctx, target);
  const chosen = subjects.filter(({ key }) => keys.includes(key));
  if (chosen.length !== new Set(keys).size || chosen.some(({ blocked }) => blocked)) {
    throw new ValidationError(undefined, { keys: ["One of the names can’t be checked now. Close this and open it again to see which."] });
  }
  const { workspaceId } = ctx;
  const companyId = "companyId" in target ? target.companyId : null;
  const activeKey = "companyId" in target ? "company:" + target.companyId : "contact:" + target.contactId;
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const { id: runId } = await tx.screeningRun.create({ data: { workspaceId, companyId, activeKey, requestedById: ctx.userId!, fuzzy }, select: { id: true } });
      await tx.screeningCheck.createMany({
        data: chosen.map((one, position) => ({ workspaceId, runId, position, companyId: one.companyId, contactId: one.contactId, name: one.name, isEntity: one.isEntity, country: one.country, dateOfBirth: one.dateOfBirth, gender: one.gender })),
      });
      await writeAudit(tx, ctx, {
        action: "SCREENING_RUN_STARTED",
        resource: companyId ? "companies" : "contacts",
        resourceId: companyId ?? chosen[0]!.contactId!,
        summary: "Started a Sentroweb check of " + (chosen.length === 1 ? chosen[0]!.name : chosen.length + " names"),
        after: { runId, names: chosen.length, fuzzy },
      });
      return { runId };
    });
  } catch (error) {
    rethrowUniqueConflict(error, "A check is already under way here. Wait until it is done.");
  }
}
