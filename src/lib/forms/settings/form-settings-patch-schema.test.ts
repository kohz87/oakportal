import { describe, expect, it } from "vitest";
import { formSettingsPatchSchema } from "@/lib/forms/settings/form-settings-patch-schema";

const VALID_PATCH = {
  acceptingResponses: true,
  closesAt: "2026-12-01T00:00:00Z",
  saveAndContinue: false,
  completion: { reviewStep: true, reviewTitle: "Check", submitLabel: "Send", successMessage: null, showPdfActions: false },
  notifications: {
    completionRecipientEmails: ["staff@example.com"],
    attachmentMode: "link_only",
    staffEmailEnabled: true,
  },
  drafts: { enabled: true, autoDeleteDays: 21 },
  hideLogo: true,
  hideFooter: false,
  fileNaming: { pdfTemplate: "{form}" },
  responseTable: { summaryFieldKeys: ["q1"], columnOrder: ["q2"], columnWidths: { q1: 300 } },
  panelOpacity: 80,
  headingColor: "#1F3A5F",
};

function passes(value: unknown): boolean {
  return formSettingsPatchSchema.safeParse(value).success;
}

describe("formSettingsPatchSchema", () => {
  it("accepts a valid patch", () => {
    expect(passes(VALID_PATCH)).toBe(true);
  });

  it("accepts an empty patch", () => {
    expect(passes({})).toBe(true);
  });

  it("fails an unknown top-level key", () => {
    expect(passes({ bogus: 1 })).toBe(false);
  });

  it("fails a template key, which only the template service writes", () => {
    expect(passes({ template: { key: "k", version: 1 } })).toBe(false);
  });

  it("fails an unknown key inside a section", () => {
    expect(passes({ drafts: { enabled: true, other: 1 } })).toBe(false);
    expect(passes({ completion: { reviewStep: true, other: 1 } })).toBe(false);
  });

  it.each([
    ["autoDeleteDays 0", 0, false],
    ["autoDeleteDays 1", 1, true],
    ["autoDeleteDays 365", 365, true],
    ["autoDeleteDays 366", 366, false],
    ["autoDeleteDays 7.5", 7.5, false],
  ])("drafts %s", (_label, value, expected) => {
    expect(passes({ drafts: { autoDeleteDays: value } })).toBe(expected);
  });

  it.each([
    ["red", "red", false],
    ["a short hex", "#abc", false],
    ["a long hex in lower case", "#1f3a5f", true],
    ["a long hex in upper case", "#1F3A5F", true],
    ["null", null, true],
  ])("headingColor %s", (_label, value, expected) => {
    expect(passes({ headingColor: value })).toBe(expected);
  });

  it.each([
    ["a label of 60 characters", 60, true],
    ["a label of 61 characters", 61, false],
  ])("completion.submitLabel with %s", (_label, length, expected) => {
    expect(passes({ completion: { submitLabel: "a".repeat(length) } })).toBe(expected);
  });

  it("accepts staffEmailEnabled in notifications", () => {
    expect(passes({ notifications: { staffEmailEnabled: true } })).toBe(true);
  });

  it("fails an invalid recipient email", () => {
    expect(passes({ notifications: { completionRecipientEmails: ["not-an-email"] } })).toBe(false);
  });

  it("fails an unknown attachment mode", () => {
    expect(passes({ notifications: { attachmentMode: "email" } })).toBe(false);
  });

  it.each([
    ["an ISO text", "2026-12-01T00:00:00Z", true],
    ["an ISO text with an offset", "2026-12-01T08:00:00+08:00", true],
    ["a text that is not a date", "not a date", false],
    ["null", null, true],
  ])("closesAt %s", (_label, value, expected) => {
    expect(passes({ closesAt: value })).toBe(expected);
  });

  it.each([
    ["opacity -1", -1, false],
    ["opacity 0", 0, true],
    ["opacity 100", 100, true],
    ["opacity 101", 101, false],
  ])("panelOpacity %s", (_label, value, expected) => {
    expect(passes({ panelOpacity: value })).toBe(expected);
  });

  it.each([
    ["119", 119, false],
    ["120", 120, true],
    ["900", 900, true],
    ["901", 901, false],
  ])("a column width of %s", (_label, value, expected) => {
    expect(passes({ responseTable: { columnWidths: { q1: value } } })).toBe(expected);
  });

  it("fails a fileNaming pdfTemplate longer than 240", () => {
    expect(passes({ fileNaming: { pdfTemplate: "a".repeat(241) } })).toBe(false);
  });

  it.each(["i18n", "aiParsing", "backgroundImageUrl", "backgroundImageOpacity"])("refuses the %s key, which no screen edits this round", (key) => {
    expect(passes({ [key]: key === "backgroundImageUrl" ? "/images/a.png" : key === "backgroundImageOpacity" ? 30 : {} })).toBe(false);
  });
});
