import type { ParameterDraft } from "./parameter-draft";

// One parameter in the stored definition shape. Choice options only apply to the ENUM type.
export function parameterToDefinition(draft: ParameterDraft): Record<string, unknown> {
  const out: Record<string, unknown> = {
    key: draft.key.trim(),
    label: draft.label.trim(),
    type: draft.type,
    required: draft.required,
    description: draft.description.trim() || null,
  };
  if (draft.type === "ENUM") {
    out.options = draft.options.split(",").map((option) => option.trim()).filter((option) => option.length > 0);
  }
  return out;
}
