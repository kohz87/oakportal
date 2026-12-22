import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { liveListName } from "@/lib/live-doc/people/live-list-name";
import { hasPermission } from "@/lib/permissions/has-permission";
import { offeredParties } from "@/lib/templates/party/offered-parties";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { Party } from "@/lib/templates/party/party-types";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { loadCompanyParties } from "../people/load-company-parties";

// Whom the document's own company lists today for each of its repeated sections' lists, by the list's name. Empty when the document repeats
// for nobody, has no company any more, or the person may not read companies: they can still take people out and bring them back.
export async function loadLiveLists(ctx: Ctx, input: { companyId: string | null; state: LiveState }): Promise<Record<string, Party[]>> {
  const rules = new Map(
    Object.values(input.state.sections).flatMap(({ pattern }) => {
      const rule = pattern && partyRule(repeatListTag(pattern.attrs) ?? "");
      return rule ? [[liveListName(pattern.attrs)!, rule] as const] : [];
    }),
  );
  if (rules.size === 0 || !input.companyId || !(await hasPermission(ctx, "companies", "read"))) return {};
  try {
    const listed = await loadCompanyParties(ctx, input.companyId);
    return Object.fromEntries(
      [...rules].map(([list, rule]) => {
        const officers = offeredParties(rule, "officers", listed.officers);
        const others = offeredParties(rule, "shareholders", listed.shareholders).filter((party) => !officers.some((one) => one.key === party.key));
        return [list, [...officers, ...others]];
      }),
    );
  } catch (err) {
    if (err instanceof NotFoundError) return {};
    throw err;
  }
}
