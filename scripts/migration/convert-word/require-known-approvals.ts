import type { Ctx } from "../../../src/lib/ctx/types";
import { getTemplate } from "../../../src/server/templates/get-template";
import { newestVersionOf } from "./newest-version-of";

// Refuses the whole run when an approved id is not the current version of one of these Word templates: a wrong id must not pass for an approval nobody noticed.
export async function requireKnownApprovals(ctx: Ctx, wordTemplateIds: readonly string[], approved: ReadonlySet<string>): Promise<void> {
  if (approved.size === 0) return;
  const known = new Set<string>();
  for (const id of wordTemplateIds) known.add((await newestVersionOf(ctx, await getTemplate(ctx, id)))?.id ?? "");
  const unknown = [...approved].filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Error("--approve takes the ids of the newest versions of Word templates, as the report gives them. Not one of those: " + unknown.join(", ") + ". Nothing was changed.");
}
