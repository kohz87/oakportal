import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { ConflictError } from "../../../src/lib/errors";
import { readOakDocMetadata } from "../../../src/lib/templates/oak-doc/read-oak-doc-metadata";
import { listConversions } from "../../../src/server/templates/convert-word/list-conversions";
import { getTemplate } from "../../../src/server/templates/get-template";
import { findStandIn } from "../../../src/server/templates/switch/find-stand-in";
import { planTemplateSwitch, type PlannedSwitch } from "../../../src/server/templates/switch/plan-template-switch";
import { readSwitchRecord } from "../../../src/server/templates/switch/read-switch-record";
import { conversionNoteCodes } from "./conversion-note-codes";
import { conversionProblems } from "./conversion-problems";
import type { ConvertEntry, WordTemplateStage } from "./convert-report-types";
import { isNamedByDraft } from "./is-named-by-draft";
import { listTemplateNeeds } from "./list-template-needs";
import { newEntry } from "./new-entry";
import { newestVersionOf } from "./newest-version-of";
import { replacedProblems } from "./replaced-problems";
import { switchPlanCodes } from "./switch-plan-codes";

// planned is the switch that would put the version in the Word template's place, from the same moment as the entry.
export type WordTemplateState = { entry: ConvertEntry & { outcome: WordTemplateStage }; planned: PlannedSwitch | null };

// Where a Word template stands now and what holds it up, read afresh each time, so a run that stopped halfway is simply taken up again. Its
// version is the newest one made from the Word file it has now. A version somebody changed, binned or went back from is left for a person, and so is
// one whose report another converter wrote.
export async function readWordTemplateStage(ctx: Ctx, wordTemplateId: string): Promise<WordTemplateState> {
  const word = await getTemplate(ctx, wordTemplateId);
  const standIn = word.isActive ? null : await findStandIn(ctx, word.id);
  if (standIn) {
    // What keeps the Word template: anything that is not known to be equal, and whatever still needs it.
    return { entry: newEntry(word.id, "REPLACED", { madeTemplateId: standIn.id, codes: [...(await replacedProblems(ctx, word, standIn.id)), ...(await listTemplateNeeds(ctx, word.id))] }), planned: null };
  }
  const newest = await newestVersionOf(ctx, word);
  if (!newest) return { entry: newEntry(word.id, "TO_CONVERT"), planned: null };

  const { id, details } = newest;
  const live = await listConversions(ctx, word.id);
  const { codes, differs, report } = conversionProblems(details, word);
  if (!word.isActive) codes.push("WORD_TEMPLATE_OFF");
  if (await readSwitchRecord(ctx, id)) codes.push("WENT_BACK_TO_WORD");
  let planned: PlannedSwitch | null = null;
  if (live.some((one) => one.isActive)) codes.push("VERSION_ALREADY_ON");
  if (newest.inBin) codes.push("VERSION_IN_BIN");
  else {
    // Taking the Word template's place makes a version too, and changes nothing of the text.
    const switches = await getScopedDb(ctx).documentTemplateVersion.count({ where: { templateId: id, reason: "switched_on" } });
    if ((await getTemplate(ctx, id)).version > 1 + switches) codes.push("CHANGED_SINCE_CONVERTED");
    // With the Word template off, another version that is on is what the switch would replace: that is left for a person too.
    if (!live.some((one) => one.isActive && (one.id === id || !word.isActive))) {
      planned = await planTemplateSwitch(ctx, id);
      // The plan's stamp stands for the two templates it read. They must be the ones looked at here.
      const same = planned.plan.kind === "use" && planned.off?.id === word.id && planned.off.version === word.version && readOakDocMetadata(planned.off.contentJson)?.sha256 === readOakDocMetadata(word.contentJson)?.sha256;
      if (!same) throw new ConflictError("This template changed while it was being looked at. Run the step again.");
      codes.push(...switchPlanCodes(planned.plan));
    }
  }
  const warnings = (await isNamedByDraft(ctx, word.id)) ? ["WIZARD_DRAFT"] : [];
  return { entry: newEntry(word.id, codes.length > 0 ? "HELD" : "TO_SWITCH", { madeTemplateId: id, codes, differs, warnings, notes: report ? conversionNoteCodes(report.report.notes) : [], ...(report?.print ? { print: report.print } : {}) }), planned };
}
