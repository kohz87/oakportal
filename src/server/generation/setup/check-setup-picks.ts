import type { Ctx } from "@/lib/ctx/types";
import { checkPicks } from "../people/check-picks";
import { tellProblem, type TellProblem } from "./tell-problem";

// One company's picked people, by list, checked (checkPicks). With tell each person is checked by themselves: one who left the company is told
// and left out, and the others stay.
export async function checkSetupPicks(ctx: Ctx, input: { companyId: string; companyIds: string[]; picks: Record<string, string[]>; templateId?: string }, tell?: TellProblem): Promise<Record<string, string[]>> {
  const { companyId, companyIds, picks } = input;
  const check = async (some: Record<string, string[]>) => (await checkPicks(ctx, { companyIds, picks: { [companyId]: some } }), true);
  if (!tell) return (await check(picks)) ? picks : {};
  const kept: Record<string, string[]> = {};
  for (const [tag, keys] of Object.entries(picks)) {
    kept[tag] = [];
    for (const key of keys) if (await tellProblem(tell, { key: tag, templateId: input.templateId, gone: true, person: key }, () => check({ [tag]: [key] }))) kept[tag].push(key);
  }
  return kept;
}
