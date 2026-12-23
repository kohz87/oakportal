import type { CompanyAnswers, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import { questionsInUse } from "@/lib/templates/company-answers/questions-in-use";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { certainFieldKeys } from "@/lib/templates/sections/certain-field-keys";
import type { RuleValuesInput } from "../actions/load-rule-values-action";
import type { WizardTemplate } from "./wizard-types";

// What to ask the server so that the sections' rules can be shown, or null when every rule tests a shared value (the page knows those).
// Only what such a rule depends on is sent: the year end that always prints, the answers to the person and fee questions a rule tests, and
// the changed record value it tests.
export function ruleValuesInput(input: {
  templates: readonly WizardTemplate[];
  companyIds: readonly string[];
  specs: readonly FieldSpec[];
  questions: readonly CompanyQuestion[];
  shared: Readonly<Record<string, string>>;
  answers: CompanyAnswers;
}): RuleValuesInput | null {
  const { companyIds, specs, shared } = input;
  const ruled = (template: WizardTemplate) =>
    (template.sections ?? []).flatMap(({ attrs }) => {
      const rule = attrs.use === "required" ? null : wholeRule(attrs);
      return rule && !specs.some((spec) => spec.key === rule.field) ? [rule.field] : [];
    });
  const templates = input.templates.filter((template) => ruled(template).length > 0);
  if (templates.length === 0 || companyIds.length === 0) return null;
  const fields = new Set(templates.flatMap(ruled));
  const certain = new Set(templates.flatMap(({ uses = [], sections = [] }) => certainFieldKeys(uses, sections)));
  const yearEnds = [...fields].some(isCompanyDerivedKey) ? specs.filter((spec) => certain.has(spec.key) && documentYearEnd([spec], {}) !== undefined) : [];
  const asked = questionsInUse(input.questions, fields).map(({ key }) => key);
  const answers = Object.entries(input.answers).map(([companyId, own]) => [companyId, Object.fromEntries(Object.entries(own).filter(([key]) => asked.includes(key) || (isCompanyDerivedKey(key) && fields.has(key))))] as const);
  return {
    templateIds: input.templates.map(({ id }) => id),
    companyIds: [...companyIds],
    masterValues: Object.fromEntries(yearEnds.map(({ key }) => [key, shared[key] ?? ""])),
    companyAnswers: Object.fromEntries(answers.filter(([, own]) => Object.keys(own).length > 0)),
    templateVersions: Object.fromEntries(input.templates.flatMap(({ id, version }) => (version === undefined ? [] : [[id, version]]))),
  };
}
