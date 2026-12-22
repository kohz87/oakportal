import { readText } from "@/app/(staff)/documents/forms/_lib/read-text";

// The choice display settings the panel posted, for the question types that show them. Empty when the panel has none (a
// text question), so the stored settings are left as they are.
export function readChoiceSettings(formData: FormData): { choiceSettings?: { layout?: "list" | "buttons" | "row"; inlineRight?: boolean; minSelected?: number | null; allowCustom?: boolean } } {
  const type = readText(formData, "choiceSettingsFor");
  if (type === "SINGLE_CHOICE" || type === "MULTIPLE_CHOICE") {
    const posted = readText(formData, "choiceLayout");
    const settings: { layout: "list" | "buttons" | "row"; inlineRight: boolean; minSelected?: number | null } = {
      layout: posted === "buttons" || posted === "row" ? posted : "list",
      inlineRight: formData.get("choiceInlineRight") === "true",
    };
    if (type === "MULTIPLE_CHOICE") {
      const minimum = Number.parseInt(readText(formData, "choiceMinSelected"), 10);
      settings.minSelected = Number.isInteger(minimum) && minimum >= 1 ? Math.min(minimum, 500) : null;
    }
    return { choiceSettings: settings };
  }
  if (type === "DROPDOWN") return { choiceSettings: { allowCustom: formData.get("choiceAllowCustom") === "true" } };
  return {};
}
