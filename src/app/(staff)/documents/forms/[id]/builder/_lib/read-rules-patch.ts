// Reads the rules editor's posted fields and returns only what changed, in Oakcloud's key names. Each rule posts as rule:<key>;
// a switch posts its own marker (rule-set:<key>) so an unchecked switch reads as off. A date bound's mode (none, fixed, today,
// relative) decides which date keys are kept. Unchanged values are left out, so a save with no change returns {}.
import { foldMimeTypes } from "@/lib/uploads/fold-mime-types";
import { FORM_UPLOAD_TYPES } from "@/lib/uploads/form-upload-types";
import { readNumberText } from "@/lib/forms/checks/read-number-text";

const TEXT_KEYS = ["startsWith", "containsText", "notContainsText", "endsWith", "defaultValue", "phoneDefaultCountryCode", "timezoneDefault"];
const NUMBER_KEYS = ["minLength", "maxLength", "min", "max", "equal", "maxFileSizeMb"];
const TOGGLE_KEYS = ["defaultToday", "alwaysDefaultToday", "splitPhoneCountryCode", "allowMultipleFiles"];

export function readRulesPatch(formData: FormData): { inputType?: string; rules?: Record<string, unknown> } {
  let original: Record<string, unknown> = {};
  const rawOriginal = formData.get("originalRules");
  if (typeof rawOriginal === "string") {
    try {
      const parsed: unknown = JSON.parse(rawOriginal);
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) original = parsed as Record<string, unknown>;
    } catch {
      original = {};
    }
  }
  const text = (name: string): string | null => {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : null;
  };
  // A blank text, an empty list and a missing value all mean "no value".
  const blank = (value: unknown): unknown => (value === undefined || value === "" || (Array.isArray(value) && value.length === 0) ? null : value);
  const rules: Record<string, unknown> = {};
  const set = (key: string, value: unknown) => {
    if (JSON.stringify(blank(value) ?? null) !== JSON.stringify(blank(original[key]) ?? null)) rules[key] = blank(value);
  };
  const numberFrom = (raw: string | null): unknown => {
    if (raw === null || raw === "") return null;
    return readNumberText(raw) ?? raw;
  };
  // A date offset's default is 0, so a blank offset only changes a stored offset that is not 0.
  const setOffset = (key: string, value: unknown) => {
    const current = typeof original[key] === "number" ? original[key] : 0;
    if (value === null ? current !== 0 : value !== current) rules[key] = value;
  };

  // Text rules are kept exactly as typed ("Mr " keeps its space); a default's line breaks are made the same as stored ones.
  for (const key of TEXT_KEYS) {
    const raw = formData.get("rule:" + key);
    if (typeof raw === "string") set(key, key === "defaultValue" ? raw.replace(/\r\n/g, "\n") : raw);
  }
  // The file name pattern is stored trimmed (the stored one is read trimmed too), so spaces alone change nothing.
  const fileName = text("rule:uploadFileNameTemplate");
  if (fileName !== null && fileName !== (original.uploadFileNameTemplate ?? "")) rules.uploadFileNameTemplate = fileName || null;
  for (const key of NUMBER_KEYS) {
    const raw = text("rule:" + key);
    if (raw !== null) set(key, numberFrom(raw));
  }
  for (const key of TOGGLE_KEYS) {
    if (formData.has("rule-set:" + key)) set(key, formData.has("rule:" + key));
  }
  for (const side of ["min", "max"] as const) {
    const dateKey = side + "Date";
    const referenceKey = side + "DateFieldKey";
    // The fixed limit and the count from another date are separate: each is sent only when its own controls were posted.
    const mode = text("date-mode:" + side);
    if (mode === "fixed") {
      const raw = text("rule:" + dateKey);
      if (raw !== null) set(dateKey, raw);
    } else if (mode === "today" || mode === "none") {
      set(dateKey, mode === "today" ? "today" : null);
    }
    const reference = text("rule:" + referenceKey);
    if (reference !== null) {
      set(referenceKey, reference);
      // Only clearing a reference that was stored clears the counts; typing a count with no question still reaches the save, which refuses it.
      const cleared = reference === "" && typeof original[referenceKey] === "string" && original[referenceKey] !== "";
      // Choosing "not counted from another date" clears that end's offsets too, so no offset is left without a question.
      setOffset(side + "DateOffsetDays", cleared ? null : numberFrom(text("rule:" + side + "DateOffsetDays")));
      setOffset(side + "DateOffsetMonths", cleared ? null : numberFrom(text("rule:" + side + "DateOffsetMonths")));
    }
  }
  if (formData.has("rule-set:allowedMimeTypes")) {
    const ticked = FORM_UPLOAD_TYPES.map((type) => type.mime).filter((mime) => formData.has("rule-type:" + mime));
    const kept = formData.getAll("kept-type").filter((value): value is string => typeof value === "string" && !ticked.includes(value));
    const next = [...ticked, ...kept];
    // The same set of types, in another order or spelled with an alias, is no change; nor is the default five when none is stored.
    const was = Array.isArray(original.allowedMimeTypes) ? original.allowedMimeTypes : [];
    const asSet = (list: readonly unknown[]) => JSON.stringify([...foldMimeTypes(list).known].sort()) + JSON.stringify([...foldMimeTypes(list).other].sort());
    const defaults = FORM_UPLOAD_TYPES.filter((type) => type.byDefault).map((type) => type.mime);
    if (asSet(next) !== asSet(was.length === 0 ? defaults : was)) set("allowedMimeTypes", next);
  }

  const result: { inputType?: string; rules?: Record<string, unknown> } = {};
  // The plain text type is stored as no type, so "text" and "no type" are the same answer.
  const plain = (value: string | null) => (value === null || value === "text" ? "" : value);
  const inputType = text("inputType");
  if (inputType !== null && plain(inputType) !== plain(text("originalInputType"))) result.inputType = inputType;
  if (Object.keys(rules).length > 0) result.rules = rules;
  return result;
}
