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
import { loadPickedPeople } from "../people/load-picked-people";
import { defaultPeople } from "./default-people";

export type RepeatPeople = Record<string, RepeatPerson[]>;

// The people of every list these sections print for one company, by the list's tag: those picked, else the list's default, each with the
// answers given about them. ID numbers are masked. Only the sections a document has are given here, so nobody is read for one that is off.
// An answer that does not fit, or a picked person who is gone, throws.
export async function loadRepeatPeople(
  ctx: Ctx,
  input: {
    companyId: string;
    // When the people were picked.
    since: Date;
    sections: readonly SectionNode[];
    partials: PartialMap;
    placeholders: unknown;
    picks: Readonly<Record<string, readonly string[]>> | null;
    answers: Readonly<OakDocPersonAnswers>;
    master: Readonly<Record<string, string>>;
  },
): Promise<RepeatPeople> {
  const { companyId, picks } = input;
  const items: Record<string, OakDocItem[]> = {};
  for (const tag of new Set(input.sections.map(({ attrs }) => repeatListTag(attrs)))) {
    const rule = tag === null ? null : partyRule(tag);
    if (tag === null || !rule) continue;
    const keys = picks && Object.hasOwn(picks, tag) ? (picks[tag] ?? []) : await defaultPeople(ctx, companyId, rule);
    items[tag] = await loadPickedPeople(ctx, { companyId, keys, rule, since: input.since });
  }
  const filled = fillPersonAnswers({ items, fields: personQuestionsInDoc(input.sections, input.partials, input.placeholders), answers: input.answers, shared: input.master });
  if (filled.issues.length > 0) {
    throw new ValidationError("Some answers about people need fixing before this document can be made. " + filled.issues.slice(0, 3).map((issue) => issue.message).join(" "));
  }
  return Object.fromEntries(Object.entries(filled.items).map(([tag, list]) => [tag, toRepeatRows(list)]));
}
