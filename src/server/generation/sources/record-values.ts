import type { FieldLook } from "@/lib/templates/field-look/field-look-types";
import { printFieldLook } from "@/lib/templates/field-look/print-field-look";
import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import { evaluateCondition } from "@/lib/templates/oak-doc/evaluate-condition";
import type { FieldControl } from "@/lib/templates/oak-doc/list-field-controls";
import { printControlValue } from "@/lib/templates/oak-doc/print-control-value";
import type { TitleOptions } from "@/lib/templates/oak-doc/read-title-options";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import type { RecordReader } from "./load-record-reader";

// One record field the documents of a company print. value: as they print it, null when it prints as a blank. plain: the record's own text,
// when that is something else (a field in capitals or with a date pattern). styles: how the fields that print it ask for it, when one asks
// for anything. names: a list of people instead. hidden: it comes from the contacts, which this person may not read, so not even whether it is
// blank is told. wordGap: the record has it (plain), but a Word template cannot print it. leftOut: it is blank, and the Word template leaves the
// text about it out. templates: which ones, when they do not all print the same.
export type RecordValue = { key: string; value: string | null; plain?: string; styles?: TitleOptions[]; names?: string[]; hidden?: true; wordGap?: true; leftOut?: true; templates?: string[] };

// A document of the company: word is set for one made from a Word template, whose file says what it prints. looks: how an Oakportal template prints a field, where it says so.
export type RecordDocument = { template: string; yearEnd: string | null | undefined; keys: readonly string[]; looks?: ReadonlyMap<string, readonly (FieldLook | null)[]>; word: readonly FieldControl[] | null };

const PLAIN: TitleOptions = { textCase: null, dateFormat: null };
type Variant = RecordValue & { templates: string[]; styles: TitleOptions[] };

// Every record field the documents of one company print, in the order of the field list, and the keys of those that will be marked blanks. A
// blank in a block of a Word file that leaves itself out is not among those. A condition on anything but the company's record counts as met.
export function recordValues(documents: readonly RecordDocument[], reader: RecordReader, mayReadContacts: boolean): { record: RecordValue[]; missing: string[] } {
  const found = new Map<string, Map<string, Variant>>();
  const missing = new Set<string>();
  const add = (template: string, one: RecordValue, style = PLAIN) => {
    const variants = found.get(one.key) ?? new Map<string, Variant>();
    const id = JSON.stringify([one.value, one.wordGap]);
    const same: Variant = variants.get(id) ?? { ...one, styles: [], templates: [] };
    if (!same.templates.includes(template)) same.templates.push(template);
    if (!same.styles.some((other) => other.textCase === style.textCase && other.dateFormat === style.dateFormat)) same.styles.push(style);
    // One place that prints the blank is enough for it to be one.
    if (!one.leftOut) delete same.leftOut;
    found.set(one.key, variants.set(id, same));
  };
  const tested = { ...reader.word.values, ...reader.word.conditions };
  for (const { template, yearEnd, keys, looks, word } of documents) {
    const data = reader.plain(yearEnd);
    const read = (key: string) => formatTokenValue(lookupPath({ data, aliases: {} }, key));
    for (const { tag: key, style, conditions } of word ?? []) {
      const own = formatTokenValue(reader.word.values[key]);
      const onRecord = own ?? read(key);
      const value = own === null ? null : printControlValue(own, style, reader.word.dates[key]);
      const printed = conditions.every((condition) => !condition.field.startsWith("company.") || evaluateCondition(condition, tested));
      add(template, { key, value, ...(onRecord !== null && onRecord !== value ? { plain: onRecord } : {}), ...(own === null && onRecord !== null ? { wordGap: true } : {}), ...(own === null && !printed ? { leftOut: true } : {}) }, style);
      if (own === null && printed) missing.add(key);
    }
    for (const key of word ? [] : keys) {
      if (REPEAT_BLOCKS.some((block) => block.list === key)) {
        const rows = Array.isArray(data[key]) ? (data[key] as { name?: unknown }[]) : [];
        add(template, { key, value: null, names: [...new Set(rows.flatMap(({ name }) => formatTokenValue(name) ?? []))] });
        continue;
      }
      if (!PLACEHOLDER_CATALOGUE.some((entry) => entry.key === key)) continue;
      if (key.startsWith("contact.") && !mayReadContacts) {
        add(template, { key, value: null, hidden: true });
        continue;
      }
      const onRecord = read(key);
      for (const look of looks?.get(key) ?? [null]) {
        const value = onRecord === null ? null : printFieldLook(onRecord, look);
        add(template, { key, value, ...(value !== onRecord ? { plain: onRecord! } : {}) }, look ? { textCase: look.letterCase, dateFormat: look.date } : PLAIN);
      }
      if (onRecord === null) missing.add(key);
    }
  }
  const order = [...PLACEHOLDER_CATALOGUE.map((entry) => entry.key), ...REPEAT_BLOCKS.map((block) => block.list as string)];
  const placed = [...found.keys()].sort((a, b) => (order.indexOf(a) + 1 || Infinity) - (order.indexOf(b) + 1 || Infinity) || 0);
  const record = placed.flatMap((key) => {
    const variants = [...found.get(key)!.values()];
    return variants.map(({ templates, styles, ...one }): RecordValue => ({
      ...one,
      ...(styles.some((style) => style.textCase || style.dateFormat) ? { styles } : {}),
      ...(variants.length > 1 ? { templates } : {}),
    }));
  });
  return { record, missing: [...missing] };
}
