import { formText } from "../../_shared/form-text";

// Reads the type-specific settings the builder form posts (fields named cfg_*) into stored settings. Empty fields give no key.
export function readFormSettings(formData: FormData, actionType: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const text = (key: string) => formText(formData, "cfg_" + key);
  const put = (key: string, value: unknown) => {
    if (value !== undefined && value !== null && value !== "") out[key] = value;
  };
  if (actionType === "FORM_REQUEST") put("formId", text("formId"));
  if (actionType === "DOCUMENT_REQUEST") {
    const lines = String(formData.get("cfg_items") ?? "").split("\n").map((line) => line.trim()).filter((line) => line !== "");
    put("items", lines.length > 0 ? lines : undefined);
    put("message", text("message"));
  }
  if (actionType === "APPROVAL") {
    const approver = text("approver") ?? "";
    if (approver.startsWith("user:")) put("approverUserId", approver.slice(5));
    if (approver.startsWith("role:")) put("approverRoleId", approver.slice(5));
  }
  if (actionType === "CREATE_SERVICE") put("serviceVariantId", text("serviceVariantId"));
  if (actionType === "WAIT_UNTIL") {
    put("mode", text("mode"));
    put("date", text("date"));
    const offset = text("offsetDays");
    put("offsetDays", offset !== undefined && /^-?\d{1,3}$/.test(offset) ? Number(offset) : undefined);
  }
  if (actionType === "AGENT_STEP") put("instruction", text("instruction"));
  return out;
}
