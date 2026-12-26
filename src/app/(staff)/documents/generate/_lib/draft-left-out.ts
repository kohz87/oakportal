import { countNoun } from "@/lib/labels/count-noun";
import { namesInShort } from "@/lib/templates/clear/names-in-short";
import { GONE_WHY, type GoneTemplate } from "@/lib/templates/gone/gone-templates-text";
import { draftKeeps } from "./draft-keeps";
import type { WizardCompany, WizardTemplate } from "./wizard-types";

// What a saved draft names that its page cannot open any more, in one sentence for the person: each template by its name and why (gone, as the server read them), or by how many when nobody knows more, and the companies that
// were deleted. Null when everything is there. wizardStateFromDraft leaves the same ones out; the draft on the server keeps them until something in it is changed, so what comes back meanwhile is in it again.
export function draftLeftOut(saved: { templateIds: readonly string[]; companyIds: readonly string[] }, templates: readonly WizardTemplate[], companies: readonly WizardCompany[], gone: readonly GoneTemplate[] = []): string | null {
  const there = saved.templateIds.flatMap((id) => templates.find((template) => template.id === id) ?? []);
  const unusable = there.filter((template) => !draftKeeps(template)).map(({ name }) => "“" + name + "”, which cannot be used here now");
  const away = saved.templateIds.filter((id) => !there.some((template) => template.id === id));
  const named = gone.filter(({ id, name }) => name !== null && away.includes(id));
  const byName = (["bin", "off"] as const).flatMap((why) => {
    const these = named.filter((one) => one.why === why);
    return these.length === 0 ? [] : [namesInShort(these.map(({ name }) => "“" + name + "”")) + ", which " + (these.length === 1 ? "is " : "are ") + GONE_WHY[why]];
  });
  const unnamed = away.length - named.length;
  const companiesGone = saved.companyIds.filter((id) => !companies.some((company) => company.id === id)).length;
  const out = [...unusable, ...byName, ...(unnamed > 0 ? [countNoun(unnamed, "template") + " deleted or switched off since"] : []), ...(companiesGone > 0 ? [countNoun(companiesGone, "company", "companies") + " deleted since"] : [])];
  return out.length === 0 ? null : "Left out of this draft: " + out.join("; ") + ". What was filled in for the rest is as you left it.";
}
