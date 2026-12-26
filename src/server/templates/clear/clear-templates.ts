import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { binMoveStops } from "@/lib/templates/clear/bin-move-stops";
import { clearResult } from "@/lib/templates/clear/clear-result";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayClear } from "./assert-may-clear";
import { loadClearFacts } from "./load-clear-facts";
import { lockEverything } from "./lock-everything";
import { clearTemplatesSchema } from "./schemas";
import { readWordAgreements } from "./read-word-agreements";
import { writeBinGroup, type MovedToBin } from "./write-bin-group";

// "Remove all but…": moves exactly what the person was shown as going, in one transaction. Under the locks everything is read and worked out again: when anything that is to go is locked by now, is gone, or is
// printed by something that stays (a template made meanwhile too), nothing moves. Refused, with names, while an automation that is on makes one of the templates.
// check runs under the locks before anything changes: it throws when a caller has reasons of its own to refuse.
export async function clearTemplates(ctx: Ctx, input: unknown, check?: (tx: ScopedTx) => Promise<void>): Promise<MovedToBin> {
  const { go } = parseOrThrow(clearTemplatesSchema, input);
  await assertMayClear(ctx);
  const [wordAgreements, seesAutomations] = await Promise.all([readWordAgreements(ctx), hasPermission(ctx, "automations", "read")]);
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      await lockEverything(tx, ctx.workspaceId);
      const facts = await loadClearFacts(tx, ctx.workspaceId, { wordAgreements, seesAutomations });
      const kept = <T extends { id: string }>(all: readonly T[], going: readonly string[]) => all.filter((one) => !going.includes(one.id)).map((one) => one.id);
      const result = clearResult(facts, { templateIds: kept(facts.templates, go.templateIds), sectionIds: kept(facts.sections, go.sectionIds) });
      const now = { templateIds: result.templates.go.map((one) => one.id), sectionIds: result.sections.go.map((one) => one.id) };
      const same = (a: readonly string[], b: readonly string[]) => new Set(a).size === b.length && b.every((id) => a.includes(id));
      if (!same(go.templateIds, now.templateIds) || !same(go.sectionIds, now.sectionIds)) throw new ConflictError("Something here changed while you were looking. Check it again.");
      const stops = binMoveStops(facts, now);
      if (stops.length > 0) throw new ConflictError(stops.map((one) => one.text).join(" "));
      await check?.(tx);
      return writeBinGroup(tx, ctx, facts, now, "TEMPLATES_CLEARED");
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}
