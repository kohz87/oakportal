import { createHash } from "node:crypto";
import type { DocumentTemplate } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { AGREEMENT_SLOTS } from "@/lib/templates/oak-doc/to-tiptap/is-structure-tag";
import { linksToMove } from "@/lib/templates/switch/links-to-move";
import type { SwitchRecord } from "@/lib/templates/switch/switch-record-schema";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { problemsForPrepareDocument } from "@/server/automations/problems-for-prepare-document";
import { readPlaceholderKeys } from "@/server/generation/read-placeholder-keys";
import { findConversionReport } from "../convert-word/find-conversion-report";
import { requirePersonWriter } from "../require-person-writer";
import { countOpenRuns } from "./count-open-runs";
import { findStandIn } from "./find-stand-in";
import { findTemplateSwitch } from "./find-template-switch";
import { listTemplateUsers, type PresetUse, type StepUse } from "./list-template-users";
import { readSwitchRecord } from "./read-switch-record";
import { withStepTemplate } from "./with-step-template";

export type PlannedSwitch = {
  plan: TemplateSwitchPlan;
  on: DocumentTemplate | null;
  off: DocumentTemplate | null;
  // The links that move from off to on; none for a plain on or off.
  presets: PresetUse[];
  steps: StepUse[];
  kept: SwitchRecord["kept"];
};

// Works out what turning a template on or off would change, and what stops it. The dialog shows the plan, and the switch makes it again
// under its locks and compares the stamps. Only an automation that is on is a reason to stop: one that is paused or a draft moves, and
// says what it still needs before it can be turned on.
export async function planTemplateSwitch(ctx: Ctx, templateId: string): Promise<PlannedSwitch> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const found = await findTemplateSwitch(ctx, templateId);
  const swaps = found.kind === "use" || found.kind === "back";
  const on = found.kind === "use" ? found.made : found.kind === "back" ? found.word : found.kind === "on" ? found.template : null;
  const off = found.kind === "use" ? found.word : found.kind === "back" ? found.made : found.kind === "off" ? found.template : null;
  const users = await listTemplateUsers(ctx, [on, off].flatMap((one) => one?.id ?? []));
  let { presets, steps } = users;
  if (swaps && on && off) {
    const kept = found.kind === "back" ? (await readSwitchRecord(ctx, off.id))?.kept : undefined;
    // An automation turned on since the switch must not be left with a template that is off.
    const keptSteps = (kept?.steps ?? []).filter((id) => !steps.some((step) => step.id === id && step.automation.on));
    const movedPresets = linksToMove(presets, off.id, on.id, kept?.presetItems);
    const movedSteps = linksToMove(steps, off.id, on.id, keptSteps);
    presets = presets.filter((one) => movedPresets.includes(one.id));
    steps = steps.filter((one) => movedSteps.includes(one.id));
  }

  const seesAutomations = await hasPermission(ctx, "automations", "read");
  const automations: TemplateSwitchPlan["automations"] = [];
  for (const { automation, config } of steps) {
    const problems = on ? await problemsForPrepareDocument(ctx, automation.trigger, withStepTemplate(config, on.id), { evenOff: true }) : [];
    automations.push({ id: automation.id, name: seesAutomations ? automation.name : null, on: automation.on, problems });
  }

  const stops: string[] = [];
  if (found.kind === "use") {
    const rival = found.word.isActive ? null : await findStandIn(ctx, found.word.id);
    if (rival) stops.push("“" + rival.name + "” already stands in for this Word template. Go back to the Word template there first.");
    // A version made since holds them as blocks; only an old one still asks for them as fields.
    if (readPlaceholderKeys(found.made.placeholders).some((key) => AGREEMENT_SLOTS.has(key))) {
      stops.push("This version was made before Oakportal templates could print an agreement's services, fees and companies. Make a new Oakportal version of the Word template, and use that one.");
    }
  }
  const stuck = swaps ? automations.filter((one) => one.on && one.problems.length > 0).length : 0;
  if (stuck > 0) stops.push(countNoun(stuck, "automation") + (stuck === 1 ? " that is on does" : " that are on do") + " not fit this template. Pause " + (stuck === 1 ? "it" : "them") + " first, or change the questions in the template.");

  const report = found.kind === "use" || found.kind === "on" ? await findConversionReport(ctx, on!.id) : null;
  const shown = {
    kind: found.kind,
    name: (on ?? off)!.name,
    otherName: swaps ? off!.name : null,
    presets: [...new Set(presets.map((one) => one.name))],
    automations,
    report: report && { notes: report.notes, words: report.words },
    stops,
  };
  const state = [on, off].map((one) => one && [one.id, one.version, one.isActive]);
  const links = [presets.map((one) => one.id), steps.map((one) => [one.id, one.automation.revision])];
  const stamp = createHash("sha256").update(JSON.stringify([shown, state, links])).digest("hex");
  const already = <T extends { id: string; templateId: string }>(list: readonly T[]) => list.filter((one) => one.templateId === on?.id).map((one) => one.id);
  return {
    plan: { ...shown, runs: off ? await countOpenRuns(ctx, off.id) : 0, stamp },
    on,
    off,
    presets: swaps ? presets : [],
    steps: swaps ? steps : [],
    kept: { presetItems: already(users.presets), steps: already(users.steps) },
  };
}
