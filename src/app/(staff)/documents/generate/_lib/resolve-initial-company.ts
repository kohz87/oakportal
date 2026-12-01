import type { WizardCompany } from "./wizard-types";

// The company the page was opened for (?companyId=): the ID is looked for in the listed companies first, then looked up on its own (the list
// holds the first 500 only). A found company that is not listed is put in its place by name, so the list stays in order. An ID that is empty, not
// found, or refused by the lookup (no permission, a failure) is ignored: the wizard opens as it would without it.
export async function resolveInitialCompany(
  param: string | null,
  companies: readonly WizardCompany[],
  lookup: (companyId: string) => Promise<WizardCompany | null>,
): Promise<{ companies: WizardCompany[]; initialCompanyId: string | undefined }> {
  if (!param) return { companies: [...companies], initialCompanyId: undefined };
  if (companies.some((company) => company.id === param)) return { companies: [...companies], initialCompanyId: param };
  const found = await lookup(param).catch(() => null);
  if (!found) return { companies: [...companies], initialCompanyId: undefined };
  const at = companies.findIndex((company) => company.name.localeCompare(found.name) > 0);
  const merged = [...companies];
  merged.splice(at === -1 ? merged.length : at, 0, found);
  return { companies: merged, initialCompanyId: found.id };
}
