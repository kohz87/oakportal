// Coverage and round-trip checks for the made-up "ZZ UX TEST" forms, with no database. Every LIVE-KEYS name must appear,
// the readers must read every stored key back, the references must point at earlier questions, and the publish rules
// must pass on the rows the seed builds. Settings modules are loaded inside the cases that need them.
import { describe, expect, it } from "vitest";
import { FormFieldType } from "../../src/generated/prisma/enums";
import { FORM_INPUT_TYPES } from "../../src/lib/forms/input-type";
import { readFieldOptions } from "../../src/lib/forms/options/read-field-option";
import { readFieldValidation } from "../../src/lib/forms/validation/read-field-validation";
import { findPublishableChoiceProblems } from "../../src/server/forms/find-publishable-choice-problems";
import { hasUnsupportedCondition } from "../../src/server/forms/has-unsupported-condition";
import { toFieldKey } from "../../src/server/forms/to-field-key";
import { buildAiReview } from "../../prisma/seed-data/forms/ux/build-ai-review";
import { buildResponseMetadata } from "../../prisma/seed-data/forms/ux/build-response-metadata";
import { CHOICES_FORM } from "../../prisma/seed-data/forms/ux/choices-form";
import { DATES_FORM } from "../../prisma/seed-data/forms/ux/dates-form";
import { fillAnswerMarks } from "../../prisma/seed-data/forms/ux/fill-answer-marks";
import { INFO_FORM } from "../../prisma/seed-data/forms/ux/info-form";
import { makeSignaturePng } from "../../prisma/seed-data/forms/ux/make-signature-png";
import { makeUxField } from "../../prisma/seed-data/forms/ux/make-ux-field";
import { REPEAT_FORM } from "../../prisma/seed-data/forms/ux/repeat-form";
import { SETTINGS_FORM } from "../../prisma/seed-data/forms/ux/settings-form";
import { TINY_PNG_BYTES } from "../../prisma/seed-data/forms/ux/tiny-png";
import { UX_SIGNATURE_MARK, type UxForm, type UxFieldInput, type UxOption, type UxResponse } from "../../prisma/seed-data/forms/ux/ux-form-types";

// LIVE-KEYS.md, copied as names only (no counts, no values).
const LIVE_VALIDATION_KEYS = [
  "maxLength", "infoInlineCard", "tooltipEnabled", "choiceInlineRight", "infoShowInPdf", "tooltipMode", "infoBackgroundColor",
  "tooltipInfoBackgroundColor", "layoutBreakBefore", "min", "repeatMinItems", "repeatAddLabel", "maxDate", "minDate", "maxFileSizeMb",
  "allowedMimeTypes", "faqDefaultState", "faqSearchEnabled", "splitPhoneCountryCode", "phoneDefaultCountryCode", "defaultValue",
  "minDateFieldKey", "minDateOffsetDays", "repeatMaxItems", "allowMultipleFiles", "repeatItemLabel", "minSelectedOptions",
  "uploadFileNameTemplate", "nameCheckMode", "maxDateFieldKey", "choiceLayout", "infoStopsProgress", "defaultToday", "maxDateOffsetDays",
  "infoBareStyle", "max", "allowCustomOption", "optionsFromRepeatRoleKeys", "repeatTotalLabel", "alwaysDefaultToday",
  "maxDateOffsetDaysWhen", "repeatTotalFieldKey", "infoPaddingRightPx", "minLength", "optionsFromRepeatKindKey", "minDateOffsetDaysWhen",
  "maxDateOffsetMonths", "optionsFromRepeatFieldKey", "optionsFromRepeatFieldIdKey", "faqMainToggleEnabled", "repeatTotalSuffix",
  "faqMainDefaultExpanded", "infoPaddingLeftPx", "timezoneDefault", "repeatTotalTarget",
];
const LIVE_OPTION_KEYS = [
  "value", "label", "bodyHtml", "textInputLabel", "allowTextInput", "defaultSelected", "condition", "requiredSelected",
  "childOptions", "childSelectionMode", "tooltipText",
];
const LIVE_SETTINGS_KEYS = [
  "notifications", "drafts", "backgroundImageUrl", "hideFooter", "responseTable", "i18n", "hideLogo", "backgroundImageOpacity",
  "panelOpacity", "completion", "headingColor", "template", "fileNaming", "aiParsing",
];
const LIVE_SETTINGS_SECOND_KEYS = [
  "drafts.enabled", "drafts.autoDeleteDays", "notifications.completionRecipientEmails", "notifications.attachmentMode",
  "responseTable.summaryFieldKeys", "responseTable.columnOrder", "responseTable.columnWidths", "i18n.translations",
  "i18n.enabledLocales", "i18n.allowLocaleSwitch", "i18n.defaultLocale", "completion.reviewStep", "completion.submitLabel",
  "completion.reviewTitle", "completion.successTitle", "completion.successMessage", "template.version", "completion.reviewIntro",
  "template.definitionHash", "completion.showPdfActions", "template.installedAt", "template.lockedAt", "template.key",
  "fileNaming.pdfTemplate", "aiParsing.customContext", "aiParsing.enabled",
];
const LIVE_INPUT_TYPES = [
  "text", "info_text", "info_heading_2", "date", "number", "repeat_start", "repeat_end", "email", "info_heading_3", "phone", "info_faq",
  "time_timezone", "shareholding_list", "info_heading_1", "position_list",
];
const LIVE_WIDTHS = [100, 50, 33, 66, 25, 75];
const LIVE_METADATA_KEYS = ["userAgent", "locale", "aiReview", "nameCheckResults", "companyIncorporation", "responseTags"];

const ALL_FORMS: UxForm[] = [INFO_FORM, CHOICES_FORM, REPEAT_FORM, DATES_FORM, SETTINGS_FORM];
const ALL_FIELDS = ALL_FORMS.flatMap((form) => form.fields);
const ALL_RESPONSES: UxResponse[] = ALL_FORMS.flatMap((form) => form.responses);
const SIGNATURE_PREFIX = "data:image/png;base64,";
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function keyOf(field: UxFieldInput): string {
  return field.key ?? toFieldKey(field.label ?? field.type);
}

function optionKeysOf(options: UxOption[] | undefined): string[] {
  if (!options) return [];
  return options.flatMap((option) => [...Object.keys(option), ...optionKeysOf(option.childOptions)]);
}

function settingKeysOf(settings: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const [key, value] of Object.entries(settings)) {
    out.push(key);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const inner of Object.keys(value)) out.push(`${key}.${inner}`);
    }
  }
  return out;
}

// The settings the seed stores for a form: the parsed patch, merged, with the template binding beside it.
async function storedSettingsOf(form: UxForm): Promise<Record<string, unknown>> {
  const { formSettingsPatchSchema } = await import("../../src/lib/forms/settings/form-settings-patch-schema");
  const { mergeFormSettings } = await import("../../src/lib/forms/settings/merge-form-settings");
  const merged: Record<string, unknown> = mergeFormSettings({}, formSettingsPatchSchema.parse(form.settings));
  if (form.template) merged.template = form.template;
  Object.assign(merged, form.rawSettings);
  return merged;
}

// Walks a stored condition (a rule, or a group of rules) and returns every field key it names.
function conditionKeysOf(node: unknown): string[] {
  if (!node || typeof node !== "object" || Array.isArray(node)) return [];
  const record = node as Record<string, unknown>;
  if (Array.isArray(record.rules)) return record.rules.flatMap((child) => conditionKeysOf(child));
  return typeof record.fieldKey === "string" ? [record.fieldKey] : [];
}

describe("UX test forms: titles", () => {
  it("has the five titles, unique, each starting ZZ UX TEST", () => {
    const titles = ALL_FORMS.map((form) => form.title);
    expect(titles).toEqual([
      "ZZ UX TEST Info and text",
      "ZZ UX TEST Choices",
      "ZZ UX TEST Repeat and uploads",
      "ZZ UX TEST Dates phone and time",
      "ZZ UX TEST Settings and signature",
    ]);
    expect(new Set(titles).size).toBe(titles.length);
    for (const title of titles) expect(title.startsWith("ZZ UX TEST")).toBe(true);
  });
});

describe("UX test forms: coverage of the live keys", () => {
  it("uses every LIVE-KEYS field validation key", () => {
    const used = new Set(ALL_FIELDS.flatMap((field) => Object.keys(field.validation ?? {})));
    for (const key of LIVE_VALIDATION_KEYS) expect(used, key).toContain(key);
  });

  it("uses every LIVE-KEYS option key, including nested options", () => {
    const used = new Set(ALL_FIELDS.flatMap((field) => optionKeysOf(field.options)));
    for (const key of LIVE_OPTION_KEYS) expect(used, key).toContain(key);
  });

  it("sets every LIVE-KEYS form setting key and second-level key", async () => {
    const used = new Set(settingKeysOf(await storedSettingsOf(SETTINGS_FORM)));
    for (const key of LIVE_SETTINGS_KEYS) expect(used, key).toContain(key);
    for (const key of LIVE_SETTINGS_SECOND_KEYS) expect(used, key).toContain(key);
  });

  it("uses every input type, the 18 Oakcloud values and the 15 LIVE-KEYS values", () => {
    const used = new Set<string>(ALL_FIELDS.flatMap((field) => (field.inputType ? [field.inputType] : [])));
    for (const inputType of FORM_INPUT_TYPES) expect(used, inputType).toContain(inputType);
    for (const inputType of LIVE_INPUT_TYPES) expect(used, inputType).toContain(inputType);
  });

  it("uses every field type", () => {
    const used = new Set<string>(ALL_FIELDS.map((field) => field.type));
    for (const type of Object.values(FormFieldType)) expect(used, type).toContain(type);
  });

  it("uses every LIVE-KEYS width", () => {
    const used = new Set(ALL_FIELDS.map((field) => field.layoutWidth ?? 100));
    for (const width of LIVE_WIDTHS) expect(used, String(width)).toContain(width);
  });

  it("uses every LIVE-KEYS submission metadata key", () => {
    const used = new Set<string>();
    for (const form of ALL_FORMS) {
      for (const row of form.responses) {
        for (const key of Object.keys(buildResponseMetadata(row))) used.add(key);
        if (row.aiReview) used.add("aiReview");
      }
    }
    for (const key of LIVE_METADATA_KEYS) expect(used, key).toContain(key);
  });

  it("has an info block for every info input type, a stop block, a FAQ, subtext, help text and tooltips", () => {
    const infoTypes = ALL_FIELDS.filter((field) => field.inputType?.startsWith("info_") || field.inputType === "block_divider");
    expect(infoTypes.length).toBeGreaterThan(0);
    expect(ALL_FIELDS.some((field) => field.validation?.infoStopsProgress === true)).toBe(true);
    expect(ALL_FIELDS.some((field) => field.inputType === "info_faq")).toBe(true);
    expect(ALL_FIELDS.some((field) => field.subtext !== undefined)).toBe(true);
    expect(ALL_FIELDS.some((field) => field.helpText !== undefined && field.validation?.tooltipMode === "inline")).toBe(true);
    expect(ALL_FIELDS.some((field) => field.helpText !== undefined && field.validation?.tooltipMode === "hover")).toBe(true);
    expect(ALL_FIELDS.filter((field) => field.type === "PAGE_BREAK").length).toBeGreaterThanOrEqual(2);
  });
});

describe("UX test forms: readers read every stored key back", () => {
  it("reads every field validation key with the value stored", () => {
    for (const field of ALL_FIELDS) {
      if (!field.validation) continue;
      const read = readFieldValidation(field.validation) as unknown as Record<string, unknown>;
      for (const [key, value] of Object.entries(field.validation)) {
        // faqMainDefaultExpanded is read as the effective value, so the stored one is not compared.
        if (key === "faqMainDefaultExpanded") continue;
        expect(read[key], `${keyOf(field)}.${key}`).toEqual(value);
      }
    }
  });

  it("reads every option back with its stored text, flags, condition and child options", () => {
    const checkOptions = (owner: string, options: UxOption[]) => {
      const read = readFieldOptions(options);
      expect(read.length, owner).toBe(options.length);
      options.forEach((option, index) => {
        const choice = read[index];
        expect(choice.label, owner).toBe(option.label);
        expect(choice.value, owner).toBe(option.value ?? option.label);
        expect(choice.bodyHtml, owner).toBe(option.bodyHtml ?? null);
        expect(choice.tooltipText, owner).toBe(option.tooltipText ?? null);
        expect(choice.allowTextInput, owner).toBe(option.allowTextInput ?? false);
        expect(choice.textInputLabel, owner).toBe(option.textInputLabel ?? null);
        expect(choice.defaultSelected, owner).toBe(option.defaultSelected ?? false);
        expect(choice.requiredSelected, owner).toBe(option.requiredSelected ?? false);
        expect(choice.condition, owner).toEqual(option.condition ?? null);
        if (option.childOptions) checkOptions(`${owner} > ${option.label}`, option.childOptions);
      });
    };
    for (const field of ALL_FIELDS) {
      if (field.options) checkOptions(keyOf(field), field.options);
    }
  });

  it("reads every settings key back with the value stored", async () => {
    const { readFormSettings } = await import("../../src/lib/forms/settings/read-form-settings");
    const stored = await storedSettingsOf(SETTINGS_FORM);
    const read = readFormSettings(stored) as unknown as Record<string, unknown>;
    expect(read.acceptingResponses).toBe(true);
    expect(read.hideLogo).toBe(true);
    expect(read.hideFooter).toBe(true);
    expect(read.completion).toMatchObject({
      reviewStep: true,
      reviewTitle: "Review your answers",
      reviewIntro: "Made-up review introduction.",
      submitLabel: "Send the form",
      successTitle: "Thank you",
      successMessage: "Made-up reference {reference}.",
      showPdfActions: false,
    });
    expect(read.notifications).toMatchObject({
      completionRecipientEmails: ["staff.one@example.com", "staff.two@example.com"],
      attachmentMode: "link_only",
      enabled: false,
    });
    expect(read.drafts).toEqual({ enabled: true, autoDeleteDays: 21 });
    expect(read.fileNaming).toMatchObject({ pdfTemplate: "ux-test-{reference}" });
    expect(read.responseTable).toMatchObject({
      summaryFieldKeys: ["signed_name"],
      columnOrder: ["__submitted", "__status", "signed_name"],
      columnWidths: { signed_name: 220 },
    });
    expect(read.i18n).toMatchObject({ defaultLocale: "en", enabledLocales: ["en", "zh"], allowLocaleSwitch: true });
    expect(Object.keys((read.i18n as { translations: Record<string, unknown> }).translations)).toEqual(["zh"]);
    expect(read.appearance).toMatchObject({
      backgroundImageUrl: "https://example.com/background.png",
      backgroundImageOpacity: 30,
      panelOpacity: 80,
      headingColor: "#1F3A5F",
    });
    expect(read.template).toMatchObject({ key: "zz-ux-test", version: 1, definitionHash: "zz", lockedAt: null });
    expect(read.aiParsing).toMatchObject({ enabled: false, customContext: "Made-up note." });
    expect(read.saveAndContinue).toBe(true);
  });
});

describe("UX test forms: references, keys and rules", () => {
  it("keeps keys unique within each form, matching the Oakcloud key pattern", () => {
    for (const form of ALL_FORMS) {
      const keys = form.fields.map(keyOf);
      expect(new Set(keys).size, form.title).toBe(keys.length);
      for (const key of keys) expect(key, form.title).toMatch(/^[a-zA-Z][a-zA-Z0-9_]*$/);
    }
  });

  it("points every condition, option condition and repeat or date reference at an earlier question", () => {
    for (const form of ALL_FORMS) {
      const keys = form.fields.map(keyOf);
      form.fields.forEach((field, index) => {
        const earlier = new Set(keys.slice(0, index));
        const refs: string[] = [...conditionKeysOf(field.condition)];
        for (const option of field.options ?? []) refs.push(...conditionKeysOf(option.condition));
        const validation = field.validation ?? {};
        for (const key of ["optionsFromRepeatFieldKey", "optionsFromRepeatFieldIdKey", "optionsFromRepeatKindKey", "minDateFieldKey", "maxDateFieldKey"]) {
          if (typeof validation[key] === "string") refs.push(validation[key] as string);
        }
        if (Array.isArray(validation.optionsFromRepeatRoleKeys)) refs.push(...(validation.optionsFromRepeatRoleKeys as string[]));
        for (const when of ["minDateOffsetDaysWhen", "maxDateOffsetDaysWhen"]) {
          const offset = validation[when] as { fieldKey?: string } | undefined;
          if (offset?.fieldKey) refs.push(offset.fieldKey);
        }
        for (const ref of refs) expect(earlier.has(ref), `${form.title} ${keyOf(field)} -> ${ref}`).toBe(true);
      });
    }
  });

  it("points repeatTotalFieldKey at a question in the same form", () => {
    for (const form of ALL_FORMS) {
      const keys = new Set(form.fields.map(keyOf));
      for (const field of form.fields) {
        const total = field.validation?.repeatTotalFieldKey;
        if (typeof total === "string") expect(keys.has(total), total).toBe(true);
      }
    }
  });

  it("pairs every repeat_start with a later repeat_end", () => {
    for (const form of ALL_FORMS) {
      const markers = form.fields.filter((field) => field.inputType === "repeat_start" || field.inputType === "repeat_end");
      expect(markers.filter((field) => field.inputType === "repeat_start").length, form.title).toBe(
        markers.filter((field) => field.inputType === "repeat_end").length,
      );
      let open = 0;
      for (const marker of markers) {
        open += marker.inputType === "repeat_start" ? 1 : -1;
        expect(open, form.title).toBeGreaterThanOrEqual(0);
      }
      expect(open, form.title).toBe(0);
    }
  });

  it("gives every response answer a question in its form, and every upload one too", () => {
    for (const form of ALL_FORMS) {
      const keys = new Set(form.fields.map(keyOf));
      for (const row of form.responses) {
        for (const key of Object.keys(row.answers)) expect(keys.has(key), `${form.title} ${key}`).toBe(true);
        if (row.upload) expect(keys.has(row.upload.fieldKey), `${form.title} ${row.upload.fieldKey}`).toBe(true);
      }
    }
  });

  it("keeps the Oakcloud cross-field rules: min not above max, lengths, offsets, counts, repeat bounds and FAQ items", () => {
    for (const field of ALL_FIELDS) {
      const v = field.validation ?? {};
      const label = keyOf(field);
      if (typeof v.min === "number" && typeof v.max === "number") expect(v.min <= v.max, label).toBe(true);
      if (typeof v.minLength === "number" && typeof v.maxLength === "number") expect(v.minLength <= v.maxLength, label).toBe(true);
      if (typeof v.repeatMinItems === "number" && typeof v.repeatMaxItems === "number") expect(v.repeatMaxItems >= v.repeatMinItems, label).toBe(true);
      if (typeof v.minSelectedOptions === "number") expect(v.minSelectedOptions <= (field.options?.length ?? 0), label).toBe(true);
      if (v.minDateOffsetDays !== undefined) expect(v.minDateFieldKey, label).toBeDefined();
      if (v.maxDateOffsetDays !== undefined) expect(v.maxDateFieldKey, label).toBeDefined();
      if (v.minDateOffsetMonths !== undefined) expect(v.minDateFieldKey, label).toBeDefined();
      if (v.maxDateOffsetMonths !== undefined) expect(v.maxDateFieldKey, label).toBeDefined();
      if (v.minDateOffsetDaysWhen !== undefined) expect(v.minDateFieldKey, label).toBeDefined();
      if (v.maxDateOffsetDaysWhen !== undefined) expect(v.maxDateFieldKey, label).toBeDefined();
      if (field.inputType === "info_faq") {
        for (const item of field.options ?? []) {
          expect(item.label.trim() !== "", label).toBe(true);
          expect((item.bodyHtml ?? "").trim() !== "", label).toBe(true);
        }
      }
    }
    const dates = DATES_FORM.fields.find((field) => keyOf(field) === "booking_date");
    expect(dates?.validation?.minDate).toBe("today");
  });

  it("passes the publish checks on the rows the seed builds", () => {
    for (const form of ALL_FORMS) {
      const rows = form.fields.map((field, index) => makeUxField(field, index));
      const keys = new Set(rows.map((row) => row.key));
      const questions = rows.map((row) => ({
        key: row.key,
        label: row.label ?? null,
        type: row.type,
        options: row.options ?? null,
        condition: row.condition ?? null,
      }));
      expect(findPublishableChoiceProblems(questions), form.title).toEqual({ duplicates: [], nested: [] });
      for (const row of rows) {
        expect(hasUnsupportedCondition(row.condition ?? null, keys), `${form.title} ${row.key}`).toBe(false);
      }
    }
  });
});

describe("UX test forms: signature, tiny PNG and AI review helpers", () => {
  it("builds a small signature PNG data URL with PNG magic bytes", () => {
    const png = makeSignaturePng();
    expect(png.startsWith(SIGNATURE_PREFIX)).toBe(true);
    expect(png.length).toBeLessThan(3000);
    const bytes = Buffer.from(png.slice(SIGNATURE_PREFIX.length), "base64");
    expect([...bytes.subarray(0, 8)]).toEqual(PNG_MAGIC);
    expect(bytes.readUInt32BE(16)).toBe(160);
    expect(bytes.readUInt32BE(20)).toBe(48);
  });

  it("gives the tiny upload PNG the same magic bytes", () => {
    expect([...TINY_PNG_BYTES.subarray(0, 8)]).toEqual(PNG_MAGIC);
  });

  it("fills the signature mark in the settings responses with the drawn PNG", () => {
    const png = makeSignaturePng();
    const marked = SETTINGS_FORM.responses.filter((row) => row.answers.signature === UX_SIGNATURE_MARK);
    expect(marked.length).toBe(SETTINGS_FORM.responses.length);
    for (const row of marked) {
      expect(fillAnswerMarks(row.answers, png).signature).toBe(png);
    }
  });

  it("builds the AI review columns: warning unresolved, resolved and clear not", () => {
    const warning = buildAiReview("warning");
    expect(warning.hasUnresolvedAiWarning).toBe(true);
    expect(warning.aiReviewStatus).toBe("completed");
    const resolved = buildAiReview("resolved");
    expect(resolved.hasUnresolvedAiWarning).toBe(false);
    const review = resolved.metadata.aiReview as { warningSignature: string; resolvedWarningSignature: string };
    expect(review.resolvedWarningSignature).toBe(review.warningSignature);
    const clear = buildAiReview("clear");
    expect(clear.hasUnresolvedAiWarning).toBe(false);
    expect((clear.metadata.aiReview as { reviewRequired: boolean }).reviewRequired).toBe(false);
  });

  it("gives each made-up response the user agent and locale", () => {
    for (const row of ALL_RESPONSES) {
      const metadata = buildResponseMetadata(row);
      expect(metadata.userAgent).toBeDefined();
      expect(metadata.locale).toBe(row.locale);
    }
  });

  it("stores the repeat answers as one array entry per row", () => {
    for (const row of REPEAT_FORM.responses) {
      const names = row.answers.share_name as string[] | undefined;
      if (!names) continue;
      for (const key of ["share_pct", "share_kind", "share_role", "share_id"]) {
        expect((row.answers[key] as unknown[]).length, key).toBe(names.length);
      }
    }
    expect(REPEAT_FORM.responses.some((row) => row.upload !== undefined)).toBe(true);
  });
});

describe("UX test forms: made-up data only", () => {
  it("uses example.com for every email and only https://example.com/ for a web address", () => {
    const text = JSON.stringify([INFO_FORM, CHOICES_FORM, REPEAT_FORM, DATES_FORM, SETTINGS_FORM]);
    for (const match of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g)) {
      expect(match[0].endsWith("@example.com"), match[0]).toBe(true);
    }
    for (const match of text.matchAll(/https?:\/\/[^"\\\s]*/g)) {
      expect(match[0].startsWith("https://example.com/"), match[0]).toBe(true);
    }
  });

  it("has no string that looks like a UEN or an NRIC-style ID number", () => {
    const text = JSON.stringify([INFO_FORM, CHOICES_FORM, REPEAT_FORM, DATES_FORM, SETTINGS_FORM]);
    expect(text).not.toMatch(/\d{8,9}[A-Z]/);
    expect(text).not.toMatch(/[STFG]\d{7}[A-Z]/);
  });
});
