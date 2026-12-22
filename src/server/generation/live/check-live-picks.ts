import type { Ctx } from "@/lib/ctx/types";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { repeatedSections } from "@/lib/live-doc/people/repeated-sections";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { checkPicks } from "../people/check-picks";

// Refuses people a list of this document may not name, or whom this person may not pick, by the rules of the Generate documents page.
export async function checkLivePicks(ctx: Ctx, input: { companyId: string; state: LiveState; list: string; keys: readonly string[] }): Promise<void> {
  const pattern = repeatedSections(input.state, input.list)[0];
  const tag = (pattern && repeatListTag(pattern.attrs)) ?? input.list;
  await checkPicks(ctx, { companyIds: [input.companyId], picks: { [input.companyId]: { [tag]: [...input.keys] } } });
}
