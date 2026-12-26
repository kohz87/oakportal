import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { binMoveStops, type BinMoveStop } from "@/lib/templates/clear/bin-move-stops";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMayBin } from "./assert-may-bin";
import { loadClearFacts } from "./load-clear-facts";
import { recordIdsSchema } from "./schemas";
import { readWordAgreements } from "./read-word-agreements";

export type BinMoveCheck = { stops: BinMoveStop[]; notes: string[] };

// What the question before a move says: what stops it, what the agreements use of these, and what points at these templates and will say that they are gone.
export async function readBinMove(ctx: Ctx, input: unknown): Promise<BinMoveCheck> {
  const ids = parseOrThrow(recordIdsSchema, input);
  await assertMayBin(ctx, ids);
  const facts = await loadClearFacts(getScopedDb(ctx), ctx.workspaceId, { wordAgreements: await readWordAgreements(ctx), seesAutomations: await hasPermission(ctx, "automations", "read") });
  const going = (id: string) => ids.templateIds.includes(id);
  const lockNote = (one: { name: string; lock: string | null }) => one.name + ": " + one.lock!.charAt(0).toLowerCase() + one.lock!.slice(1) + ".";
  const notes = [
    ...facts.templates.filter((one) => going(one.id) && one.lock !== null).map(lockNote),
    // The scope of a service on offer stops the move (binMoveStops); an agreement's own copy and an archived service do not.
    ...facts.sections.filter((one) => ids.sectionIds.includes(one.id) && one.lock !== null && one.scopeOf.length === 0).map(lockNote),
    ...[
      [facts.presets.filter((one) => one.templateIds.some(going)).length, "preset"] as const,
      [facts.drafts.filter((one) => one.some(going)).length, "saved draft"] as const,
      [new Set(facts.automations.filter((one) => !one.on && going(one.templateId)).map((one) => one.id)).size, "automation that is off", "automations that are off"] as const,
      [facts.runs.filter(going).length, "document an automation still has to make", "documents automations still have to make"] as const,
    ].flatMap(([count, one, many]) => (count > 0 ? ["Used in " + countNoun(count, one, many) + "."] : [])),
  ];
  return { stops: binMoveStops(facts, ids), notes };
}
