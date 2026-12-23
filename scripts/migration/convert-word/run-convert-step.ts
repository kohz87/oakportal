import type { Ctx } from "../../../src/lib/ctx/types";
import { assertWorkspaceWritable } from "../../../src/lib/db/assert-workspace-writable";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { AppError } from "../../../src/lib/errors";
import { withAdvisoryLock } from "../../../src/lib/jobs/with-advisory-lock";
import { isOakDocTemplate } from "../../../src/lib/templates/is-oak-doc-template";
import { getTemplate } from "../../../src/server/templates/get-template";
import { convertOneTemplate } from "./convert-one-template";
import type { ConvertEntry, ConvertReport, ConvertStep, ReportLine, SwitchingLine } from "./convert-report-types";
import { newEntry } from "./new-entry";
import { portalPageMargins } from "./portal-page-margins";
import { readWordTemplateStage } from "./read-word-template-stage";
import { removeWordTemplate } from "./remove-word-template";
import { requireKnownApprovals } from "./require-known-approvals";
import { switchWordTemplate } from "./switch-word-template";
import { tryConversion } from "./try-conversion";
import { undoSwitch } from "./undo-switch";

export type ConvertOptions = {
  // Versions a person has looked at and allows, by id.
  approved?: readonly string[];
  // Convert again what an earlier converter made.
  again?: boolean;
  // In a dry run: also print both and compare where the text stands.
  comparePrint?: boolean;
  // For an undo: what the report to undo was about to switch.
  undo?: readonly SwitchingLine[];
  // Takes each line of the report as it is known.
  write?: (line: ReportLine) => Promise<void>;
};

// Runs one step over every Word template of the workspace that is not in the recycle bin, or an undo over what one report switched. Only one run at a time
// in a workspace. Each template is read right before it is changed, in a transaction of its own, and its line is written before the next one is begun. One that fails, whatever the reason,
// is reported and the rest go on. Only a report that can't be written stops the run: nothing may change that no report says.
export async function runConvertStep(ctx: Ctx, step: ConvertStep, { approved = [], again = false, comparePrint = false, undo = [], write = async () => {} }: ConvertOptions = {}): Promise<ConvertReport> {
  const locked = await withAdvisoryLock("convert-word-templates:" + ctx.workspaceId, async () => {
    if (step !== "dry-run") await assertWorkspaceWritable(ctx.workspaceId);
    const allowed = new Set(approved);
    const report: ConvertReport = { workspaceId: ctx.workspaceId, step, entries: [] };
    const templates = step === "undo" ? [] : await getScopedDb(ctx).documentTemplate.findMany({ where: { deletedAt: null }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { id: true, contentJson: true } });
    const ids = step === "undo" ? undo.map((one) => one.wordTemplateId) : templates.filter((one) => isOakDocTemplate(one.contentJson)).map((one) => one.id);
    await requireKnownApprovals(ctx, ids, allowed);

    let unwritten: unknown = null;
    const put = async (line: ReportLine) => {
      try {
        await write(line);
      } catch (err) {
        unwritten = err;
        throw err;
      }
    };
    const margins = comparePrint && step === "dry-run" ? await portalPageMargins(ctx) : null;
    const take = async (id: string, index: number): Promise<ConvertEntry> => {
      if (step === "undo") return undoSwitch(ctx, undo[index]!);
      if (step === "apply") return convertOneTemplate(ctx, id, again);
      if (step === "switch") return switchWordTemplate(ctx, id, allowed, put);
      if (step === "remove") return removeWordTemplate(ctx, id);
      const { entry } = await readWordTemplateStage(ctx, id);
      const isNew = entry.outcome === "TO_CONVERT";
      if (!isNew && !margins) return entry;
      const { print, ...found } = await tryConversion((await getTemplate(ctx, id)).contentJson, margins);
      // A version that is there already has its own report; only how it prints is added.
      return { ...entry, ...(isNew ? found : {}), ...(print ? { print } : {}) };
    };

    await put({ line: "run", workspaceId: ctx.workspaceId, step, at: new Date().toISOString(), templates: ids.length });
    for (const [index, id] of ids.entries()) {
      let entry: ConvertEntry;
      try {
        entry = await take(id, index);
      } catch (err) {
        if (unwritten) throw err;
        // Its message could quote the template, so only the kind of error is told.
        const kind = err instanceof Error && /^\w{1,60}$/.test(err.name) ? [err.name] : [];
        entry = newEntry(id, "FAILED", { codes: err instanceof AppError ? [err.code] : ["UNEXPECTED_ERROR", ...kind] });
      }
      report.entries.push(entry);
      await put({ line: "template", ...entry });
    }
    await put({ line: "end", templates: report.entries.length });
    return report;
  });
  if (!locked.ran) throw new Error("Another run of this script is at work in this workspace. Wait until it has ended. Nothing was changed.");
  return locked.value;
}
