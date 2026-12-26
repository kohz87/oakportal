import { countNoun } from "@/lib/labels/count-noun";
import { joinNames } from "@/lib/labels/join-names";
import type { WizardCompany, WizardTemplate } from "./wizard-types";

// What a saved draft names that its page cannot open any more, in a sentence for the person: a template that is still there but cannot be used by its name, anything deleted or switched off by how many.
// Null when everything is there. wizardStateFromDraft leaves the same ones out.
export function draftLeftOut(saved: { templateIds: readonly string[]; companyIds: readonly string[] }, templates: readonly WizardTemplate[], companies: readonly WizardCompany[]): string | null {
  const there = saved.templateIds.flatMap((id) => templates.find((template) => template.id === id) ?? []);
  const unusable = there.filter((template) => template.wordFileMissing || template.wordNeeds?.length).map(({ name }) => "“" + name + "”, which cannot be used here now");
  const templatesGone = saved.templateIds.length - there.length;
  const companiesGone = saved.companyIds.filter((id) => !companies.some((company) => company.id === id)).length;
  const out = [...unusable, ...(templatesGone > 0 ? [countNoun(templatesGone, "template") + " deleted or switched off since"] : []), ...(companiesGone > 0 ? [countNoun(companiesGone, "company", "companies") + " deleted since"] : [])];
  return out.length === 0 ? null : "Left out of this draft: " + joinNames(out) + ". What was filled in for the rest is as you left it.";
}
