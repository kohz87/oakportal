import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

// Renames an answer key wherever the form settings name it: the response table (summary keys, column order and widths),
// the PDF file name template, the respondent name questions, and the per-field translations of each locale. Returns null when nothing changed.
export function rewriteSettingsKeyReferences(settings: unknown, oldKey: string, newKey: string): Record<string, unknown> | null {
  const record = asJsonRecord(settings);
  const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
  const renameKey = (value: unknown) => (value === oldKey ? newKey : value);
  const next: Record<string, unknown> = { ...record };

  if (isRecord(record.responseTable)) {
    const table: Record<string, unknown> = { ...record.responseTable };
    if (Array.isArray(table.summaryFieldKeys)) table.summaryFieldKeys = table.summaryFieldKeys.map(renameKey);
    if (Array.isArray(table.columnOrder)) table.columnOrder = table.columnOrder.map(renameKey);
    if (isRecord(table.columnWidths)) {
      table.columnWidths = Object.fromEntries(Object.entries(table.columnWidths).map(([name, width]) => [renameKey(name), width]));
    }
    next.responseTable = table;
  }

  if (isRecord(record.respondent) && Array.isArray(record.respondent.nameFieldKeys)) {
    next.respondent = { ...record.respondent, nameFieldKeys: record.respondent.nameFieldKeys.map(renameKey) };
    const earlier = record.respondent.renamingFrom;
    if (Array.isArray(earlier)) {
      next.respondent = { ...(next.respondent as object), renamingFrom: earlier.map((keys) => (Array.isArray(keys) ? keys.map(renameKey) : keys)) };
    }
  }

  if (isRecord(record.fileNaming) && typeof record.fileNaming.pdfTemplate === "string") {
    const template = record.fileNaming.pdfTemplate;
    const renamed = template.replace(/\[([^\]]*)\]/g, (token: string, name: string) =>
      name.toLowerCase() === oldKey.toLowerCase() ? "[" + newKey + "]" : token,
    );
    next.fileNaming = { ...record.fileNaming, pdfTemplate: renamed };
  }

  if (isRecord(record.i18n) && isRecord(record.i18n.translations)) {
    const translations = Object.fromEntries(
      Object.entries(record.i18n.translations).map(([locale, value]) => [
        locale,
        isRecord(value) && isRecord(value.fields)
          ? { ...value, fields: Object.fromEntries(Object.entries(value.fields).map(([name, field]) => [renameKey(name), field])) }
          : value,
      ]),
    );
    next.i18n = { ...record.i18n, translations };
  }

  return JSON.stringify(next) === JSON.stringify(record) ? null : next;
}
