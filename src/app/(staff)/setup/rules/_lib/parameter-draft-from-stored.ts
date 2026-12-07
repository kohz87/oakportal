import { isRecord } from "@/lib/db/is-record";
import { pickOption } from "./pick-option";
import { PARAMETER_TYPE_OPTIONS, type ParameterDraft } from "./parameter-draft";

export type StoredParameter = {
  key: string;
  label: string;
  type: string;
  isRequired: boolean;
  helpText: string | null;
  validation: unknown;
};

// The editor draft for a stored parameter. Choice lists come from the validation JSON.
export function parameterDraftFromStored(row: StoredParameter): ParameterDraft {
  const validation = isRecord(row.validation) ? row.validation : {};
  const list: unknown[] = Array.isArray(validation.options) ? validation.options : [];
  return {
    key: row.key,
    label: row.label,
    type: pickOption(PARAMETER_TYPE_OPTIONS, row.type, "STRING"),
    required: row.isRequired,
    description: row.helpText ?? "",
    options: list.map(String).join(", "),
  };
}
