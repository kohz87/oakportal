import { escapeHtml } from "./escape-html";
import { FIELD_GROUND } from "./field-look/field-ground";
import type { FieldLook } from "./field-look/field-look-types";
import { fieldPlaceholder } from "./field-look/field-placeholder";

// A preview with each field that has no value as the editor shows it: its plain name on green, not {{meetingDate}}. look: how the fields in this piece of it print; names: what somebody called them. Only for a
// preview: in a document the code is how a gap is found again (findUnfilledPlaceholders).
export function nameMissingFields(html: string, look: FieldLook | null = null, names?: ReadonlyMap<string, string>): string {
  return html.replace(/<span class="tpl-missing">\{\{([\w.]+)\}\}<\/span>/g, (_span, key: string) => '<span style="' + FIELD_GROUND + '">' + escapeHtml(fieldPlaceholder(key, look, names?.get(key))) + "</span>");
}
