import type { Ctx } from "../../../src/lib/ctx/types";
import { archiveTemplate } from "../../../src/server/templates/archive-template";
import { lockTemplateUsers } from "../../../src/server/templates/switch/lock-template-users";
import type { ConvertEntry } from "./convert-report-types";
import { readWordTemplateStage } from "./read-word-template-stage";
import { requireSameStage } from "./require-same-stage";

// Moves one Word template to the recycle bin when its version stands in its place and nothing needs it. What that rests on is looked at again under the locks a
// switch takes, so nobody can go back to the Word template in between.
export async function removeWordTemplate(ctx: Ctx, wordTemplateId: string): Promise<ConvertEntry> {
  const { entry } = await readWordTemplateStage(ctx, wordTemplateId);
  if (entry.outcome !== "REPLACED" || entry.codes.length > 0) return entry;
  await archiveTemplate(ctx, wordTemplateId, async (tx) => {
    await lockTemplateUsers(tx, ctx.workspaceId, [wordTemplateId, entry.madeTemplateId!]);
    requireSameStage(entry, (await readWordTemplateStage(ctx, wordTemplateId)).entry);
  });
  return { ...entry, outcome: "REMOVED" };
}
