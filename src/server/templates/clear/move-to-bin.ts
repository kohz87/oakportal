import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { binMoveStops } from "@/lib/templates/clear/bin-move-stops";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayBin } from "./assert-may-bin";
import { loadClearFacts } from "./load-clear-facts";
import { lockEverything } from "./lock-everything";
import { recordIdsSchema } from "./schemas";
import { readWordAgreements } from "./read-word-agreements";
import { writeBinGroup, type MovedToBin } from "./write-bin-group";

// Moves these templates and sections to the recycle bin together, or none of them: refused, with names, while an automation that is on makes one of the templates, or something that
// stays prints one of the sections.
export async function moveToBin(ctx: Ctx, input: unknown): Promise<MovedToBin> {
  const chosen = parseOrThrow(recordIdsSchema, input);
  const ids = { templateIds: [...new Set(chosen.templateIds)], sectionIds: [...new Set(chosen.sectionIds)] };
  await assertMayBin(ctx, ids);
  const [wordAgreements, seesAutomations] = await Promise.all([readWordAgreements(ctx), hasPermission(ctx, "automations", "read")]);
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      await lockEverything(tx, ctx.workspaceId);
      const facts = await loadClearFacts(tx, ctx.workspaceId, { wordAgreements, seesAutomations });
      const gone = (wanted: readonly string[], live: readonly { id: string }[]) => wanted.some((id) => !live.some((one) => one.id === id));
      const [noTemplate, noSection] = [gone(ids.templateIds, facts.templates), gone(ids.sectionIds, facts.sections)];
      if (noTemplate || noSection) {
        const what = noTemplate ? "template" : "section";
        throw new NotFoundError(ids.templateIds.length + ids.sectionIds.length === 1 ? "This " + what + " is already in the recycle bin." : "A " + what + " you ticked is already in the recycle bin. Refresh the page and choose again.");
      }
      const stops = binMoveStops(facts, ids);
      if (stops.length > 0) throw new ConflictError(stops.map((one) => one.text).join(" "));
      return writeBinGroup(tx, ctx, facts, ids, "TEMPLATES_BINNED");
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
