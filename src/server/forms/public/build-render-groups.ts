import type { PublicFormField } from "./public-form-view";

export type RenderItem =
  | { kind: "standalone"; field: PublicFormField }
  | { kind: "group"; heading: PublicFormField | null; fields: PublicFormField[] };

// Questions that sit in a card (Oakcloud's render-groups).
const CARD_TYPES = new Set(["SHORT_TEXT", "LONG_TEXT", "DROPDOWN", "SINGLE_CHOICE", "MULTIPLE_CHOICE", "FILE_UPLOAD", "SIGNATURE", "COMPANY_NAME_CHECK"]);
const REPEAT_MARKERS = new Set(["repeat_start", "repeat_end"]);

// Groups the fields of a page into cards: a heading starts a card and the questions after it join; an inline note joins
// the open card; a stand-alone paragraph, a page break or a block closes it. Hidden fields never split a card. Order is kept.
export function buildRenderGroups(fields: readonly PublicFormField[]): RenderItem[] {
  const items: RenderItem[] = [];
  let open: { kind: "group"; heading: PublicFormField | null; fields: PublicFormField[] } | null = null;
  const flush = () => {
    if (open) items.push(open);
    open = null;
  };
  const ensureOpen = () => {
    if (!open) open = { kind: "group", heading: null, fields: [] };
    return open;
  };
  for (const field of fields) {
    if (field.type === "HIDDEN") {
      if (open) open.fields.push(field);
      else items.push({ kind: "standalone", field });
      continue;
    }
    if (field.type === "PAGE_BREAK") {
      if (REPEAT_MARKERS.has(field.inputType ?? "")) {
        ensureOpen().fields.push(field);
        continue;
      }
      flush();
      items.push({ kind: "standalone", field });
      continue;
    }
    if (field.type === "PARAGRAPH" || field.type === "HTML") {
      // As Oakcloud: an inline note joins the open card, or starts one when none is open (it is checked before the heading rule).
      if (field.type === "PARAGRAPH" && field.info?.inline) {
        ensureOpen().fields.push(field);
        continue;
      }
      if (field.info?.kind === "heading") {
        flush();
        open = { kind: "group", heading: field, fields: [] };
        continue;
      }
      flush();
      items.push({ kind: "standalone", field });
      continue;
    }
    if (CARD_TYPES.has(field.type)) {
      ensureOpen().fields.push(field);
      continue;
    }
    flush();
    items.push({ kind: "standalone", field });
  }
  flush();
  return items;
}
