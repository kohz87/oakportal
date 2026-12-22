import { escapeHtml } from "./escape-html";
import { ruleFieldLabel } from "./sections/rule-field-label";

// A preview with each field that has no value under its plain name: "Meeting date" on amber, not {{meetingDate}}. Only for a preview: in a
// document the code is how a gap is found again (findUnfilledPlaceholders).
export function nameMissingFields(html: string): string {
  return html.replace(/<span class="tpl-missing">\{\{([\w.]+)\}\}<\/span>/g, (_span, key: string) => '<span class="tpl-missing">' + escapeHtml(ruleFieldLabel(key)) + "</span>");
}
