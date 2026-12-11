// The FAQ block an imported paragraph becomes on the public form: its questions and answers, and how many start open.
// Oakcloud's info_faq paragraphs keep their questions as options with a bodyHtml answer.
import { readStoredChoices } from "@/server/forms/read-stored-choices";

export interface FaqBlock {
  title: string;
  open: "none" | "first" | "all";
  items: { header: string; bodyHtml: string }[];
}

export function readFaqBlock(field: {
  type: string;
  inputType?: string | null;
  label: string | null;
  options: unknown;
  validation?: unknown;
}): FaqBlock | null {
  if (field.type !== "PARAGRAPH" || field.inputType !== "info_faq") return null;
  // A question with no answer text still shows, as it did in Oakcloud.
  const items = readStoredChoices(field.options).map((choice) => ({ header: choice.label, bodyHtml: choice.bodyHtml ?? "" }));
  if (items.length === 0) return null;
  const title = (field.label ?? "").trim() || "Commonly asked questions";
  const state =
    field.validation !== null && typeof field.validation === "object"
      ? (field.validation as { faqDefaultState?: unknown }).faqDefaultState
      : undefined;
  const open = state === "expanded" ? "all" : state === "first_expanded" ? "first" : "none";
  return { title, open, items };
}
