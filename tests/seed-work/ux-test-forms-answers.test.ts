// Checks on the made-up "ZZ UX TEST" forms that other parts of the forms round rely on: stop blocks that can be passed, nested
// options on the right question type, settings stored as an import leaves them, and responses that the form's own rules accept.
import { describe, expect, it } from "vitest";
import { toFieldKey } from "../../src/server/forms/to-field-key";
import { CHOICES_FORM } from "../../prisma/seed-data/forms/ux/choices-form";
import { DATES_FORM } from "../../prisma/seed-data/forms/ux/dates-form";
import { INFO_FORM } from "../../prisma/seed-data/forms/ux/info-form";
import { REPEAT_FORM } from "../../prisma/seed-data/forms/ux/repeat-form";
import { SETTINGS_FORM } from "../../prisma/seed-data/forms/ux/settings-form";
import type { UxFieldInput } from "../../prisma/seed-data/forms/ux/ux-form-types";

const ALL_FORMS = [INFO_FORM, CHOICES_FORM, REPEAT_FORM, DATES_FORM, SETTINGS_FORM];
const ALL_FIELDS = ALL_FORMS.flatMap((form) => form.fields);

function keyOf(field: UxFieldInput): string {
  return field.key ?? toFieldKey(field.label ?? "");
}

function answerValue(raw: unknown): string {
  if (typeof raw === "string") return raw;
  if (raw && typeof raw === "object" && typeof (raw as { value?: unknown }).value === "string") return (raw as { value: string }).value;
  return "";
}

function conditionHolds(condition: Record<string, unknown> | undefined, answers: Record<string, unknown>): boolean {
  if (!condition) return true;
  if (Array.isArray(condition.rules)) {
    const results = (condition.rules as Record<string, unknown>[]).map((rule) => conditionHolds(rule, answers));
    return condition.logic === "or" ? results.some(Boolean) : results.every(Boolean);
  }
  const raw = answers[String(condition.fieldKey)];
  const values = Array.isArray(raw) ? raw.map(answerValue) : [answerValue(raw)];
  if (condition.operator === "equals") return values.includes(String(condition.value));
  if (condition.operator === "not_empty") return values.some((value) => value !== "");
  return true;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

describe("UX test forms: stop blocks, nested options, import-like settings and answers that could be submitted", () => {
  it("gives every stop block a condition, and every form a response where no stop block is active", () => {
    for (const form of ALL_FORMS) {
      const stops = form.fields.filter((field) => field.validation?.infoStopsProgress === true);
      for (const stop of stops) expect(stop.condition, `${form.title} ${keyOf(stop)}`).toBeDefined();
      if (stops.length === 0) continue;
      expect(form.responses.some((row) => stops.every((stop) => !conditionHolds(stop.condition, row.answers))), form.title).toBe(true);
    }
  });

  it("puts nested options only on list-layout multiple-choice questions, and stores children in a response", () => {
    const nested = ALL_FIELDS.filter((field) => (field.options ?? []).some((option) => (option.childOptions ?? []).length > 0));
    expect(nested.length).toBeGreaterThan(0);
    for (const field of nested) {
      expect(field.type, keyOf(field)).toBe("MULTIPLE_CHOICE");
      expect(field.validation?.choiceLayout ?? "list", keyOf(field)).toBe("list");
      const withChildren = CHOICES_FORM.responses.some((row) => JSON.stringify(row.answers[keyOf(field)] ?? "").includes('"children"'));
      expect(withChildren, keyOf(field)).toBe(true);
    }
  });

  it("stores one form's settings as an import leaves them: drafts without saveAndContinue, and Oakcloud's storage route", async () => {
    const { readFormSettings } = await import("../../src/lib/forms/settings/read-form-settings");
    const raw = DATES_FORM.rawSettings ?? {};
    expect(raw.drafts).toBeDefined();
    expect("saveAndContinue" in raw).toBe(false);
    expect(String(raw.backgroundImageUrl)).toMatch(/^\/api\/storage\//);
    const read = readFormSettings(raw);
    expect(read.saveAndContinue).toBe(false);
    expect(read.appearance.backgroundImageUrl).toBeNull();
    expect(read.notifications.enabled).toBe(false);
  });

  it("gives every response the answers its own form would accept", () => {
    for (const form of ALL_FORMS) {
      for (const row of form.responses) {
        const where = `${form.title} ${row.name}`;
        for (const field of form.fields) {
          const key = keyOf(field);
          const shown = conditionHolds(field.condition, row.answers);
          const raw = row.answers[key];
          if (!shown) {
            expect(raw, `${where} ${key} answered while hidden`).toBeUndefined();
            continue;
          }
          const infoOnly = field.type === "PARAGRAPH" || field.type === "HTML" || field.type === "PAGE_BREAK" || field.type === "HIDDEN";
          const hasUpload = row.upload?.fieldKey === key;
          if (field.isRequired && !infoOnly && !hasUpload) expect(Array.isArray(raw) ? raw.length > 0 : raw !== undefined && answerValue(raw) !== "", `${where} ${key} missing`).toBe(true);
          if (!Array.isArray(raw) || field.type !== "MULTIPLE_CHOICE") continue;
          const picked = raw.map(answerValue);
          for (const option of field.options ?? []) {
            const value = option.value ?? option.label;
            if (option.requiredSelected) expect(picked, `${where} ${key} needs ${value}`).toContain(value);
            if (picked.includes(value)) expect(conditionHolds(option.condition, row.answers), `${where} ${key} ${value} not allowed`).toBe(true);
          }
          const minimum = field.validation?.minSelectedOptions;
          if (typeof minimum === "number") expect(picked.length, `${where} ${key}`).toBeGreaterThanOrEqual(minimum);
        }
        for (const field of form.fields) {
          const v = field.validation ?? {};
          const answer = row.answers[keyOf(field)];
          if (typeof answer !== "string" || typeof v.maxDateFieldKey !== "string" || v.maxDateOffsetDays === undefined) continue;
          const base = row.answers[v.maxDateFieldKey];
          const when = v.maxDateOffsetDaysWhen as { fieldKey: string; equals: string; offsetDays: number } | undefined;
          const offset = when && answerValue(row.answers[when.fieldKey]) === when.equals ? when.offsetDays : Number(v.maxDateOffsetDays);
          expect(daysBetween(String(base), answer), `${where} ${keyOf(field)}`).toBeLessThanOrEqual(offset);
        }
        const kinds = row.answers.share_kind;
        const ids = row.answers.share_id;
        if (Array.isArray(kinds) && Array.isArray(ids) && typeof row.answers.sign_person === "string") {
          expect(kinds[ids.indexOf(row.answers.sign_person)], `${where} signer`).not.toBe("Corporate");
        }
      }
    }
  });
});
