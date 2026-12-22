import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { loadLiveFieldValues } from "@/server/intake/appliers/load-live-field-values";
import { sameLiveValue } from "@/server/intake/appliers/same-live-value";
import type { MappingTarget } from "@/server/forms/mapping-targets";
import type { ProposalFieldRow } from "@/server/forms/to-proposal-field-rows";
import { toTargetValue } from "@/server/forms/to-target-value";
import { companyFieldLabel } from "./company-field-labels";
import { companySourceValue } from "./company-source-value";
import { parseCompanySource } from "./parse-company-source";
import { validateCompanyValue } from "./validate-company-value";

export interface CompanyUpdateSetting {
  companyField: string;
  source: string;
}

// The field rows of a company update: one per company field whose source gives a new, valid value that differs from the company now.
// A blank value, and one equal to the current value, adds no row. The current value is read now, as the row's currentValue.
export async function buildCompanyUpdateFields(
  ctx: Ctx,
  input: { settings: readonly CompanyUpdateSetting[]; companyId: string; envelopeId: string; completedAt: Date | null },
): Promise<ProposalFieldRow[]> {
  const rows: ProposalFieldRow[] = [];
  const live = await loadLiveFieldValues(
    ctx,
    { companyId: input.companyId, contactId: null },
    input.settings.map((setting) => setting.companyField),
  );
  for (const setting of input.settings) {
    const source = parseCompanySource(setting.source);
    if (!source) throw new ValidationError("The source for " + companyFieldLabel(setting.companyField) + " is not valid. Change it in the step.");
    const label = companyFieldLabel(setting.companyField);
    const text = await companySourceValue(ctx, { source, label, envelopeId: input.envelopeId, completedAt: input.completedAt });
    if (text === null || text.trim() === "") continue;
    // A number or yes/no field is converted as a form answer is, then checked, compared and stored converted.
    const value = toTargetValue(setting.companyField as MappingTarget, text);
    validateCompanyValue(setting.companyField, label, value);
    const current = setting.companyField in live ? (live[setting.companyField] ?? null) : null;
    if (sameLiveValue(current, value)) continue;
    rows.push({ fieldKey: setting.companyField, label, currentValue: current, incomingValue: value });
  }
  return rows;
}
