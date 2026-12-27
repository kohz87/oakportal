import { isPersonRuleField } from "@/lib/templates/repeats/is-person-rule-field";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { repeatAliases } from "@/lib/templates/repeat-aliases";
import { findLetterProblem } from "@/lib/templates/letter/find-letter-problem";
import { definitionsProblem } from "@/lib/templates/own-fields/definitions-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { findOpenRepeat } from "./find-open-repeat";
import { findUnknownNode } from "./find-unknown-node";
import { holdsOakNode } from "./holds-oak-node";
import { isRuleField } from "./is-rule-field";
import { listSections } from "./list-sections";
import { sectionLabel } from "./section-label";
import { sectionedDocSchema } from "./sectioned-doc-schema";

// Why a template cannot be saved, or null. A template without sections or references is only looked at for its fonts, so everything that could be
// saved before sections existed still can.
export function findTemplateDocProblem(doc: TiptapNode): string | null {
  const letter = findLetterProblem(doc) ?? definitionsProblem(doc);
  if (letter || !holdsOakNode(doc)) return letter;
  const parsed = sectionedDocSchema.safeParse(doc);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "This template is not valid.";
  const aliases = repeatAliases(doc);
  const bad = listSections(doc).find(({ attrs }) => {
    const { repeat, rule } = attrs;
    if (!rule) return false;
    return repeat && personRule(attrs) ? !isPersonRuleField(rule, repeat) : !isRuleField(rule.field, aliases);
  });
  if (bad?.attrs.rule) return "The rule of the section “" + sectionLabel(bad.attrs.title) + "” uses " + bad.attrs.rule.field + ", which is not a field a rule can use.";
  return findUnknownNode(doc) ?? findOpenRepeat(doc);
}
