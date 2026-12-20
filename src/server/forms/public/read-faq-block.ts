// The FAQ block an imported paragraph becomes on the public form: its questions and answers, how many start open, and the
// search and main-toggle settings. Oakcloud's info_faq paragraphs keep their questions as options with a bodyHtml answer.
// Everything is sanitised here, so the component draws trusted strings and the sanitiser stays out of the client bundle.
import { readInputType } from "@/lib/forms/input-type";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { plainTextOfHtml } from "./plain-text-of-html";
import { sanitizeFormHtml } from "./sanitize-form-html";

export interface FaqItem {
  /** Sanitised HTML of the question. */
  header: string;
  /** Sanitised HTML of the answer. */
  bodyHtml: string;
  /** Lower-case plain text of the question and answer, for the search box. */
  searchText: string;
}

export interface FaqBlock {
  /** Sanitised HTML of the block's heading. */
  title: string;
  open: "none" | "first" | "all";
  /** Offer a search box (script only). On unless stored as off. */
  search: boolean;
  /** The whole block can be folded away. */
  toggle: boolean;
  /** When the whole block can be folded away: it starts open. */
  mainOpen: boolean;
  items: FaqItem[];
}

export function readFaqBlock(field: {
  type: string;
  inputType?: string | null;
  label: string | null;
  options: unknown;
  validation?: unknown;
}): FaqBlock | null {
  if (field.type !== "PARAGRAPH" || readInputType(field.inputType) !== "info_faq") return null;
  // A question with no answer text still shows, as it did in Oakcloud.
  const items = readFieldOptions(field.options).map((choice) => {
    const header = sanitizeFormHtml(choice.label);
    const bodyHtml = sanitizeFormHtml(choice.bodyHtml ?? "");
    return { header, bodyHtml, searchText: (plainTextOfHtml(header) + " " + plainTextOfHtml(bodyHtml)).trim().toLowerCase() };
  });
  if (items.length === 0) return null;
  const title = sanitizeFormHtml((field.label ?? "").trim() || "Commonly asked questions");
  const rules = readFieldValidation(field.validation);
  const state = rules.faqDefaultState;
  const open = state === "expanded" ? "all" : state === "first_expanded" ? "first" : "none";
  return { title, open, search: rules.faqSearchEnabled, toggle: rules.faqMainToggleEnabled, mainOpen: rules.faqMainDefaultExpanded, items };
}
