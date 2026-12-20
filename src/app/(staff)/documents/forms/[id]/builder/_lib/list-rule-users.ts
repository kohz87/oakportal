import { ruleFieldKeys } from "@/server/forms/rules/rule-field-keys";

// The plain labels of the other questions whose show or hide rule reads key, in form order. The labels are made plain in
// this file, not with plainLabel: that one is server code (sanitize-html), and this file is used by the client builder.
export function listRuleUsers(fields: readonly { key: string; label: string | null; condition: unknown }[], key: string): string[] {
  const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
  const plain = (label: string | null) => {
    const text = (label ?? "")
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<[^>]*>/g, "")
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
      .replace(/\s+/g, " ")
      .trim();
    return text === "" ? "Untitled question" : text;
  };
  return fields.filter((field) => field.key !== key && ruleFieldKeys(field.condition).includes(key)).map((field) => plain(field.label));
}
