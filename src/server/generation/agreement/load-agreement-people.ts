import type { Ctx } from "@/lib/ctx/types";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { buildOakDocListItems } from "@/lib/templates/oak-doc/build-oak-doc-list-items";
import { toRepeatRows, type RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";
import type { AgreementOf } from "./find-agreement-id";
import { loadOakDocPeople } from "../load-oak-doc-people";

// The signers and authorised representatives of the agreement a letter is made for, for those of these lists that print them, by the list's tag, in the
// order chosen on the agreement. The same people the Word letter lists. Nobody for a document without an agreement.
export async function loadAgreementPeople(ctx: Ctx, input: { companyId: string; repeats: readonly (SectionRepeat | null)[] } & AgreementOf): Promise<Record<string, RepeatPerson[]>> {
  const tags = [...new Set(input.repeats.filter(isAgreementRepeat))].map((repeat) => "repeat." + repeat);
  if (tags.length === 0) return {};
  const items = buildOakDocListItems(tags, await loadOakDocPeople(ctx, input));
  return Object.fromEntries(Object.entries(items).map(([tag, list]) => [tag, toRepeatRows(list)]));
}
