import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { fillPersonAnswers } from "@/lib/templates/oak-doc/fill-person-answers";
import type { OakDocItem } from "@/lib/templates/oak-doc/oak-doc-types";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { partyRule } from "@/lib/templates/party/party-rule";
import type { PartialMap } from "@/lib/templates/render-types";
import { personQuestionsInDoc } from "@/lib/templates/repeats/person-questions-in-doc";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { toRepeatRows, type RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { loadAgreementPeople } from "../agreement/load-agreement-people";
import { loadPickedPeople } from "../people/load-picked-people";
import { readPickedPeople } from "../people/read-picked-people";
import type { TellProblem } from "../setup/tell-problem";
import { chooseAgreementPeople } from "./choose-agreement-people";
import { defaultPeople } from "./default-people";

export type RepeatPeople = Record<string, RepeatPerson[]>;

// The people of every list these sections print for one company, by the list's tag: those picked, else the list's default, each with the
// answers given about them; an agreement's signers and representatives are those chosen on it, unless this document chose its own. ID numbers are masked. A section that is off
// has its people too: whoever switches it on later must find them there. But it asks nothing yet, so answers are checked only for the sections
// that are on, and a picked person who is gone is left out of a list only sections that are off print. For a section that is on, an answer that
// does not fit, or a picked person who is gone, throws.
export async function loadRepeatPeople(
  ctx: Ctx,
  input: {
    companyId: string;
    documentId: string;
    // The agreement chosen for it, while the document does not exist yet.
    agreementId?: string | null;
    // When the people were picked.
    since: Date;
    sections: readonly SectionNode[];
    // The ids of those that are on.
    on: ReadonlySet<string>;
    partials: PartialMap;
    placeholders: unknown;
    picks: Readonly<Record<string, readonly string[]>> | null;
    answers: Readonly<OakDocPersonAnswers>;
    master: Readonly<Record<string, string>>;
    // Given by the preview: what would throw is told, and the rest is shown.
    tell?: TellProblem;
  },
): Promise<RepeatPeople> {
  const { companyId, picks } = input;
  const printed = input.sections.filter(({ attrs }) => input.on.has(attrs.id));
  const needed = new Set(printed.map(({ attrs }) => repeatListTag(attrs)));
  const items: Record<string, OakDocItem[]> = {};
  for (const tag of new Set(input.sections.map(({ attrs }) => repeatListTag(attrs)))) {
    const rule = tag === null ? null : partyRule(tag);
    if (tag === null || !rule) continue;
    const keys = picks && Object.hasOwn(picks, tag) ? (picks[tag] ?? []) : await defaultPeople(ctx, companyId, rule);
    const pick = { companyId, keys, rule, since: input.since };
    items[tag] = needed.has(tag) && !input.tell ? await loadPickedPeople(ctx, pick) : (await readPickedPeople(ctx, pick)).items;
  }
  const named = await loadAgreementPeople(ctx, { companyId, documentId: input.documentId, chosen: input.agreementId, repeats: input.sections.map(({ attrs }) => attrs.repeat) });
  for (const [tag, listed] of Object.entries(named)) {
    if (picks && Object.hasOwn(picks, tag)) named[tag] = await chooseAgreementPeople(ctx, { companyId, tag, keys: picks[tag]!, listed, since: input.since, skipGone: !needed.has(tag) || input.tell !== undefined });
    items[tag] = named[tag]!.map((one) => ({ ...one, dates: {}, person: Object.entries(one.values).find(([key]) => key.endsWith(".name"))?.[1] ?? "" }));
  }
  const filled = fillPersonAnswers({ items, fields: personQuestionsInDoc(printed, input.partials, input.placeholders), answers: input.answers, shared: input.master });
  if (filled.issues.length > 0 && !input.tell) {
    throw new ValidationError("Some answers about people need fixing before this document can be made. " + filled.issues.slice(0, 3).map((issue) => issue.message).join(" "));
  }
  // The page tells what is wrong in the lists people are picked for (setup-list-problems.ts); an agreement's own lists are known only here.
  for (const { section, personKey, key, message } of filled.issues) if (named[section]) input.tell?.({ key: [section, personKey ?? "", key].join("\n"), message });
  return Object.fromEntries(Object.entries(filled.items).map(([tag, list]) => [tag, named[tag]?.map((one, i) => ({ ...one, values: list[i]!.values })) ?? toRepeatRows(list)]));
}
