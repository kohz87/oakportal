import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { OAK_DOC_SCALAR_SOURCES } from "@/lib/templates/oak-doc/oak-doc-scalar-sources";
import { printControlValue } from "@/lib/templates/oak-doc/print-control-value";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { recordChangeProblem } from "@/lib/templates/record-fields/record-change-problem";
import { recordChangeText } from "@/lib/templates/record-fields/record-change-text";
import { recordFieldType, type RecordFieldType } from "@/lib/templates/record-fields/record-field-type";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { RecordValue } from "@/server/generation/sources/record-values";
import { staleRecordNote } from "./stale-record-note";

export type RecordRow = {
  // Stays the same while the field is changed, so its box keeps the focus.
  id: string;
  key: string;
  // The field, and the same with the templates that print it this way when they differ.
  name: string;
  label: string;
  // What the record gives, as it prints. Null: a blank. note: why there is no value to show, when it is not simply missing.
  value: string | null;
  note: string | null;
  // It is blank, and the Word template leaves the text about it out.
  leftOut: boolean;
  // The record's own text wherever it is printed; null where nothing prints from it. onRecord: that text, also when no document can print it.
  own: (string | null)[];
  onRecord: string | null;
  // How it is typed when it may be changed here; null when it may not. start: what the box holds first.
  type: RecordFieldType | null;
  start: string;
  // The box is open with this in it. changed: what prints instead of the record's value; null while it is blank, wrong or still the same.
  typed: string | null;
  changed: string | null;
  // A changed field that no document prints: "section" when it still decides one, "none" when nothing uses it.
  unused: "section" | "none" | null;
};

export type RecordRowOptions = {
  // The record has been read, so a changed field that is not in it is one the documents do not print.
  read?: boolean;
  // The changes as they are sent.
  sent?: CompanyAnswers[string];
};

// One company's record fields as the card shows them, in the order of the field list. Today's date and the firm's own details are not the
// company's, so they are shown only when they are blank. A changed field is one row, though its templates print it differently, and it has a
// row for as long as the change is kept, even when no document prints it any more: it can always be seen and undone.
export function recordRows(record: readonly RecordValue[], own: CompanyAnswers[string] = {}, { read = false, sent = {} }: RecordRowOptions = {}): RecordRow[] {
  const typedOf = (key: string) => {
    const answer = recordFieldType(key) === null || !Object.hasOwn(own, key) ? undefined : own[key];
    return answer && "text" in answer ? answer.text : null;
  };
  const shown = record.filter(({ key, value }) => key !== "today" && !(key.startsWith("firm.") && value !== null));
  const kept = Object.keys(own).filter((key) => typedOf(key) !== null && !shown.some((one) => one.key === key));
  const row = (key: string, variants: readonly RecordValue[]): RecordRow[] => {
    const list = REPEAT_BLOCKS.find((block) => block.list === key);
    const name = list ? (key === "officers" ? "Officers" : "Shareholders") : ruleFieldLabel(OAK_DOC_SCALAR_SOURCES[key] ?? key);
    const type = recordFieldType(key);
    const typed = typedOf(key);
    const unused = variants.length > 0 || !read ? null : Object.hasOwn(sent, key) ? "section" : "none";
    const text = typed !== null && typed.trim() !== "" && recordChangeProblem(key, typed) === null ? recordChangeText(key, typed) : null;
    const texts = variants.map((one) => (one.wordGap ? null : (one.plain ?? one.value)));
    const styles = variants.flatMap((one) => one.styles ?? [{ textCase: null, dateFormat: null }]);
    const prints = text === null ? [] : styles.length === 0 ? [text.text] : [...new Set(styles.map((style) => printControlValue(text.text, style, text.iso)))];
    const changed = text === null || unused || (texts.length > 0 && texts.every((one) => one === text.text)) ? null : prints.join(" or ");
    // The one with a value stands for the field: it is the one that can be changed.
    const placed = [...variants].sort((a, b) => Number(a.value === null) - Number(b.value === null));
    const rows = (placed.length > 0 ? placed : [{ key, value: null }]).map((one: RecordValue, index): RecordRow => {
      const value = one.names ? one.names.join(", ") || null : one.value;
      const onRecord = one.plain ?? one.value;
      const start = one.wordGap ? "" : ((type === "date" && onRecord ? isoFromText(onRecord) : onRecord) ?? "");
      const note = one.hidden
        ? "Filled in from the contacts, which you can't see"
        : one.wordGap
          ? "On record as " + onRecord + ", but Word templates can't fill it in"
          : one.names && value === null
            ? "Nobody on record, so nothing is listed"
            : one.leftOut
              ? "Not on record, so the text about it is left out"
              : null;
      return { id: index === 0 ? key : key + "-" + index, key, name, label: name + (one.templates ? " (" + one.templates.join(", ") + ")" : ""), value, note, leftOut: one.leftOut === true, own: texts, onRecord, type: index === 0 ? type : null, start, typed: index === 0 ? typed : null, changed: index === 0 ? changed : null, unused };
    });
    return typed === null ? rows : rows.slice(0, 1);
  };
  const order = [...PLACEHOLDER_CATALOGUE.map((entry) => entry.key), ...REPEAT_BLOCKS.map((block) => block.list as string)];
  const place = (key: string) => order.indexOf(key) + 1 || Infinity;
  const keys = [...new Set([...shown.map(({ key }) => key), ...kept])].sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)));
  const rows = keys.flatMap((key) => row(key, shown.filter((one) => one.key === key)));
  const changes = rows.flatMap((one) => (one.changed === null ? [] : [one.key]));
  return rows.map((one) => (one.typed === null && !one.note && one.value !== null ? { ...one, note: staleRecordNote(one.key, changes) } : one));
}
