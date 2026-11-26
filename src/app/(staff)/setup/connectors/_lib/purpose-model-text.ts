// The saved model for one AI purpose, or "" when the default model is used.
export function purposeModelText(values: Record<string, unknown>, purpose: string): string {
  const models = values.purposeModels;
  if (models === null || typeof models !== "object") return "";
  const model = (models as Record<string, unknown>)[purpose];
  return typeof model === "string" ? model : "";
}
