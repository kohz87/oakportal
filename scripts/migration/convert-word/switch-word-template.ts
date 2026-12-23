import type { Ctx } from "../../../src/lib/ctx/types";
import { countOpenRuns } from "../../../src/server/templates/switch/count-open-runs";
import { switchTemplate } from "../../../src/server/templates/switch/switch-template";
import { APPROVABLE_CODES } from "./convert-code-words";
import type { ConvertEntry, SwitchingLine } from "./convert-report-types";
import { readWordTemplateStage } from "./read-word-template-stage";
import { requireSameStage } from "./require-same-stage";

// Puts the version of one Word template in its place when nothing holds it, or when a person approved it and only their judgment was asked for.
// Everything is looked at again under the switch's locks. What was approved is kept with the switch, for --remove (replaced-problems.ts). announce writes the line that makes an undo possible, before anything changes.
export async function switchWordTemplate(ctx: Ctx, wordTemplateId: string, approved: ReadonlySet<string>, announce: (line: SwitchingLine) => Promise<void>): Promise<ConvertEntry> {
  const { entry, planned } = await readWordTemplateStage(ctx, wordTemplateId);
  const { madeTemplateId, outcome, codes } = entry;
  const allowed = outcome === "TO_SWITCH" || (outcome === "HELD" && approved.has(madeTemplateId ?? "") && codes.every((code) => APPROVABLE_CODES.has(code)));
  if (!allowed || !planned?.on || !madeTemplateId) return entry;
  await announce({ line: "switching", wordTemplateId, madeTemplateId, madeVersion: planned.on.version });
  await switchTemplate(ctx, { templateId: madeTemplateId, stamp: planned.plan.stamp }, async () => requireSameStage(entry, (await readWordTemplateStage(ctx, wordTemplateId)).entry), codes);
  // A run takes no lock when it starts, so one may have slipped in: it is reported, as it names the template that is off now.
  const late = (await countOpenRuns(ctx, wordTemplateId)) > 0 ? ["RUN_STARTED_MEANWHILE"] : [];
  return { ...entry, outcome: "SWITCHED", warnings: [...entry.warnings, ...late] };
}
