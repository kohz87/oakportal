import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { findStandIn } from "../../../src/server/templates/switch/find-stand-in";
import { planTemplateSwitch, type PlannedSwitch } from "../../../src/server/templates/switch/plan-template-switch";
import { switchTemplate } from "../../../src/server/templates/switch/switch-template";
import type { ConvertEntry, SwitchingLine } from "./convert-report-types";
import { isNamedByDraft } from "./is-named-by-draft";
import { newEntry } from "./new-entry";
import { requireSameStage } from "./require-same-stage";
import { switchPlanCodes } from "./switch-plan-codes";

// Puts one Word template back in the place a run gave to its version, with its presets and automations, as "Go back to the Word template" does. Left as it is when
// the version was changed since, is no longer the one in place, or something under way needs it. Looked at again under the locks.
export async function undoSwitch(ctx: Ctx, { wordTemplateId, madeTemplateId, madeVersion }: SwitchingLine): Promise<ConvertEntry> {
  const look = async (): Promise<{ entry: ConvertEntry; planned: PlannedSwitch | null }> => {
    const rows = await getScopedDb(ctx).documentTemplate.findMany({ where: { id: { in: [wordTemplateId, madeTemplateId] } } });
    const word = rows.find((one) => one.id === wordTemplateId);
    const made = rows.find((one) => one.id === madeTemplateId);
    const held = (...codes: string[]) => ({ entry: newEntry(wordTemplateId, "HELD", { madeTemplateId, codes }), planned: null });
    if (word && !word.deletedAt && word.isActive && !made?.isActive) return { entry: newEntry(wordTemplateId, "ON_WORD", { madeTemplateId }), planned: null };
    if (!word || word.deletedAt) return held("WORD_TEMPLATE_IN_BIN");
    if (!made || made.deletedAt || word.isActive || (await findStandIn(ctx, wordTemplateId))?.id !== madeTemplateId) return held("NOT_IN_PLACE");
    const planned = await planTemplateSwitch(ctx, wordTemplateId);
    if (planned.plan.kind !== "back" || planned.on?.id !== wordTemplateId || planned.off?.id !== madeTemplateId) return held("NOT_IN_PLACE");
    const codes = [...(planned.off.version === madeVersion + 1 ? [] : ["CHANGED_SINCE_SWITCHED"]), ...switchPlanCodes(planned.plan)];
    if (codes.length > 0) return held(...codes);
    return { entry: newEntry(wordTemplateId, "REPLACED", { madeTemplateId, warnings: (await isNamedByDraft(ctx, madeTemplateId)) ? ["WIZARD_DRAFT"] : [] }), planned };
  };
  const { entry, planned } = await look();
  if (!planned) return entry;
  await switchTemplate(ctx, { templateId: wordTemplateId, stamp: planned.plan.stamp }, async () => requireSameStage(entry, (await look()).entry));
  return { ...entry, outcome: "SWITCHED_BACK" };
}
