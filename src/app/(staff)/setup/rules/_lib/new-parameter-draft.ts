import type { ParameterDraft } from "./parameter-draft";

export function newParameterDraft(): ParameterDraft {
  return { key: "", label: "", type: "STRING", required: false, description: "", options: "" };
}
