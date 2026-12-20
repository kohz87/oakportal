import { describe, expect, it } from "vitest";
import type { FormSettings } from "@/lib/forms/settings/form-settings";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS: FormSettings = {
  acceptingResponses: true,
  closesAt: null,
  saveAndContinue: true,
  completion: {
    reviewStep: false,
    reviewTitle: null,
    reviewIntro: null,
    submitLabel: null,
    successTitle: null,
    successMessage: null,
    showPdfActions: true,
  },
  notifications: { completionRecipientEmails: [], attachmentMode: "attachments", enabled: false },
  drafts: { enabled: false, autoDeleteDays: 14 },
  hideLogo: false,
  hideFooter: false,
  fileNaming: { pdfTemplate: null },
  responseTable: { summaryFieldKeys: [], columnOrder: [], columnWidths: {} },
  i18n: { defaultLocale: "en", enabledLocales: ["en"], allowLocaleSwitch: true, translations: {} },
  appearance: { backgroundImageUrl: null, backgroundImageOpacity: 40, panelOpacity: 100, headingColor: null },
  template: null,
  aiParsing: { enabled: false, customContext: null },
};

describe("readFormSettings defaults", () => {
  it("gives the whole default object for null and for an empty record", () => {
    expect(readFormSettings(null)).toEqual(DEFAULTS);
    expect(readFormSettings({})).toEqual(DEFAULTS);
  });

  it.each([undefined, "text", 42, [], { hideLogo: "yes", drafts: "x", i18n: [] }])(
    "never throws and gives the defaults for %j",
    (raw) => {
      expect(readFormSettings(deepFreeze(raw))).toEqual(DEFAULTS);
    },
  );

  it("returns a new object and never changes the input", () => {
    const input = deepFreeze({ notifications: { completionRecipientEmails: ["a@example.com"] }, hideLogo: true });
    const snapshot = JSON.stringify(input);
    const out = readFormSettings(input);
    expect(out).not.toBe(input);
    expect(out.notifications.completionRecipientEmails).not.toBe(input.notifications.completionRecipientEmails);
    expect(JSON.stringify(input)).toBe(snapshot);
  });
});

// saveAndContinue (Oakportal's key) wins, then imported drafts.enabled, else true.
describe("readFormSettings saveAndContinue", () => {
  it.each([
    ["saveAndContinue false beats drafts.enabled true", { saveAndContinue: false, drafts: { enabled: true } }, false],
    ["saveAndContinue true beats drafts.enabled false", { saveAndContinue: true, drafts: { enabled: false } }, true],
    ["only drafts.enabled false gives false", { drafts: { enabled: false } }, false],
    ["only drafts.enabled true gives true", { drafts: { enabled: true } }, true],
    ["neither key gives true", {}, true],
    ["a wrong-typed saveAndContinue falls through to drafts", { saveAndContinue: "no", drafts: { enabled: false } }, false],
  ])("%s", (_label, stored, expected) => {
    expect(readFormSettings(deepFreeze(stored)).saveAndContinue).toBe(expected);
  });
});

// staff mail is off unless staffEmailEnabled is stored as true.
describe("readFormSettings notifications", () => {
  it("imported notifications stay off", () => {
    const read = readFormSettings(
      deepFreeze({ notifications: { completionRecipientEmails: ["a@example.com"], attachmentMode: "link_only" } }),
    );
    expect(read.notifications.enabled).toBe(false);
  });

  it("staffEmailEnabled as the text true stays off", () => {
    expect(readFormSettings(deepFreeze({ notifications: { staffEmailEnabled: "true" } })).notifications.enabled).toBe(false);
  });

  it("staffEmailEnabled true turns it on", () => {
    expect(readFormSettings(deepFreeze({ notifications: { staffEmailEnabled: true } })).notifications.enabled).toBe(true);
  });
});

describe("readFormSettings clamps", () => {
  it.each([
    [0, 1],
    [400, 365],
    ["30", 30],
    ["x", 14],
    [7.9, 7],
  ])("autoDeleteDays %j gives %i", (value, expected) => {
    expect(readFormSettings({ drafts: { autoDeleteDays: value } }).drafts.autoDeleteDays).toBe(expected);
  });

  it.each([
    [50, 120],
    [5000, 900],
    ["300", 120],
    [300.4, 300],
  ])("a response column width %j gives %i", (value, expected) => {
    const read = readFormSettings({ responseTable: { columnWidths: { q1: value } } });
    expect(read.responseTable.columnWidths.q1 ?? null).toBe(typeof value === "string" ? null : expected);
  });

  it.each([
    [-5, 0],
    [140, 100],
    ["50", 40],
  ])("backgroundImageOpacity %j gives %i", (value, expected) => {
    expect(readFormSettings({ backgroundImageOpacity: value }).appearance.backgroundImageOpacity).toBe(expected);
  });

  it.each([
    [-5, 0],
    [140, 100],
    ["50", 100],
  ])("panelOpacity %j gives %i", (value, expected) => {
    expect(readFormSettings({ panelOpacity: value }).appearance.panelOpacity).toBe(expected);
  });
});

describe("readFormSettings closesAt", () => {
  it("reads a valid closing time as a Date", () => {
    expect(readFormSettings({ closesAt: "2026-12-01T00:00:00Z" }).closesAt?.toISOString()).toBe(
      "2026-12-01T00:00:00.000Z",
    );
  });

  it.each([
    ["an invalid string", "not a date"],
    ["a number", 1767225600000],
    ["null", null],
  ])("gives no closing time for %s", (_label, value) => {
    expect(readFormSettings({ closesAt: value }).closesAt).toBeNull();
  });

  it("returns a past date as a Date (access is worked out elsewhere)", () => {
    expect(readFormSettings({ closesAt: "2020-01-01T00:00:00Z" }).closesAt).toEqual(new Date("2020-01-01T00:00:00Z"));
  });
});

describe("readFormSettings backgroundImageUrl", () => {
  it.each([
    ["https://example.com/a.png", "https://example.com/a.png"],
    ["/images/a.png", "/images/a.png"],
    ["//evil.example/a.png", null],
    ["javascript:alert(1)", null],
    ["tenant/forms/x/branding/background.png", null],
    ["   ", null],
  ])("backgroundImageUrl %j gives %j", (value, expected) => {
    expect(readFormSettings({ backgroundImageUrl: value }).appearance.backgroundImageUrl).toBe(expected);
  });
});

describe("readFormSettings i18n", () => {
  it("canonicalises a locale code", () => {
    expect(readFormSettings({ i18n: { enabledLocales: ["en-sg"] } }).i18n.enabledLocales).toEqual(["en", "en-SG"]);
  });

  it("drops a locale that is not valid", () => {
    expect(readFormSettings({ i18n: { enabledLocales: ["not a locale", "zh"] } }).i18n.enabledLocales).toEqual(["en", "zh"]);
  });

  it("adds the default first when the enabled list does not name it", () => {
    expect(readFormSettings({ i18n: { defaultLocale: "zh", enabledLocales: ["en"] } }).i18n.enabledLocales).toEqual([
      "zh",
      "en",
    ]);
  });

  it("keeps allowLocaleSwitch false", () => {
    expect(readFormSettings({ i18n: { allowLocaleSwitch: false } }).i18n.allowLocaleSwitch).toBe(false);
  });

  it("drops a translated locale whose only text is an empty ui", () => {
    expect(readFormSettings({ i18n: { translations: { zh: { form: {}, fields: {}, ui: { k: "  " } } } } }).i18n.translations).toEqual(
      {},
    );
  });
});

// Each key of LIVE-KEYS "Form settings keys" and "Form settings second-level keys" (plain names, copied from LIVE-KEYS).
// A key that the reader does not read fails here: its row must read the stored value back.
const LIVE_KEY_NAMES = [
  "notifications",
  "drafts",
  "backgroundImageUrl",
  "hideFooter",
  "responseTable",
  "i18n",
  "hideLogo",
  "backgroundImageOpacity",
  "panelOpacity",
  "completion",
  "headingColor",
  "template",
  "fileNaming",
  "aiParsing",
  "drafts.enabled",
  "drafts.autoDeleteDays",
  "notifications.completionRecipientEmails",
  "notifications.attachmentMode",
  "responseTable.summaryFieldKeys",
  "responseTable.columnOrder",
  "responseTable.columnWidths",
  "i18n.translations",
  "i18n.enabledLocales",
  "i18n.allowLocaleSwitch",
  "i18n.defaultLocale",
  "completion.reviewStep",
  "completion.submitLabel",
  "completion.reviewTitle",
  "completion.successTitle",
  "completion.successMessage",
  "template.version",
  "completion.reviewIntro",
  "template.definitionHash",
  "completion.showPdfActions",
  "template.installedAt",
  "template.lockedAt",
  "template.key",
  "fileNaming.pdfTemplate",
  "aiParsing.customContext",
  "aiParsing.enabled",
];

type Row = [name: string, stored: Record<string, unknown>, read: (f: FormSettings) => unknown, expected: unknown];

const LIVE_KEY_ROWS: Row[] = [
  ["notifications", { notifications: { staffEmailEnabled: true } }, (f) => f.notifications.enabled, true],
  ["drafts", { drafts: { autoDeleteDays: 21 } }, (f) => f.drafts.autoDeleteDays, 21],
  ["backgroundImageUrl", { backgroundImageUrl: "https://example.com/" }, (f) => f.appearance.backgroundImageUrl, "https://example.com/"],
  ["hideFooter", { hideFooter: true }, (f) => f.hideFooter, true],
  ["responseTable", { responseTable: { columnOrder: ["a"] } }, (f) => f.responseTable.columnOrder, ["a"]],
  ["i18n", { i18n: { defaultLocale: "zh" } }, (f) => f.i18n.defaultLocale, "zh"],
  ["hideLogo", { hideLogo: true }, (f) => f.hideLogo, true],
  ["backgroundImageOpacity", { backgroundImageOpacity: 30 }, (f) => f.appearance.backgroundImageOpacity, 30],
  ["panelOpacity", { panelOpacity: 80 }, (f) => f.appearance.panelOpacity, 80],
  ["completion", { completion: { reviewStep: true } }, (f) => f.completion.reviewStep, true],
  ["headingColor", { headingColor: "#1f3a5f" }, (f) => f.appearance.headingColor, "#1F3A5F"],
  ["template", { template: { key: "zz-ux-test", version: 1 } }, (f) => f.template?.key, "zz-ux-test"],
  ["fileNaming", { fileNaming: { pdfTemplate: "{form}" } }, (f) => f.fileNaming.pdfTemplate, "{form}"],
  ["aiParsing", { aiParsing: { enabled: true } }, (f) => f.aiParsing.enabled, true],
  ["drafts.enabled", { drafts: { enabled: true } }, (f) => f.drafts.enabled, true],
  ["drafts.autoDeleteDays", { drafts: { autoDeleteDays: 21 } }, (f) => f.drafts.autoDeleteDays, 21],
  ["notifications.completionRecipientEmails", { notifications: { completionRecipientEmails: ["A@example.com"] } }, (f) => f.notifications.completionRecipientEmails, ["a@example.com"]],
  ["notifications.attachmentMode", { notifications: { attachmentMode: "link_only" } }, (f) => f.notifications.attachmentMode, "link_only"],
  ["responseTable.summaryFieldKeys", { responseTable: { summaryFieldKeys: ["q1"] } }, (f) => f.responseTable.summaryFieldKeys, ["q1"]],
  ["responseTable.columnOrder", { responseTable: { columnOrder: ["q2"] } }, (f) => f.responseTable.columnOrder, ["q2"]],
  ["responseTable.columnWidths", { responseTable: { columnWidths: { q1: 300 } } }, (f) => f.responseTable.columnWidths, { q1: 300 }],
  ["i18n.translations", { i18n: { translations: { zh: { form: { title: "T" }, fields: {}, ui: {} } } } }, (f) => Object.keys(f.i18n.translations), ["zh"]],
  ["i18n.enabledLocales", { i18n: { enabledLocales: ["zh"] } }, (f) => f.i18n.enabledLocales, ["en", "zh"]],
  ["i18n.allowLocaleSwitch", { i18n: { allowLocaleSwitch: false } }, (f) => f.i18n.allowLocaleSwitch, false],
  ["i18n.defaultLocale", { i18n: { defaultLocale: "ja" } }, (f) => f.i18n.defaultLocale, "ja"],
  ["completion.reviewStep", { completion: { reviewStep: true } }, (f) => f.completion.reviewStep, true],
  ["completion.submitLabel", { completion: { submitLabel: "Send" } }, (f) => f.completion.submitLabel, "Send"],
  ["completion.reviewTitle", { completion: { reviewTitle: "Check" } }, (f) => f.completion.reviewTitle, "Check"],
  ["completion.successTitle", { completion: { successTitle: "Done" } }, (f) => f.completion.successTitle, "Done"],
  ["completion.successMessage", { completion: { successMessage: "Thanks" } }, (f) => f.completion.successMessage, "Thanks"],
  ["template.version", { template: { key: "k", version: 2 } }, (f) => f.template?.version, 2],
  ["completion.reviewIntro", { completion: { reviewIntro: "Intro" } }, (f) => f.completion.reviewIntro, "Intro"],
  ["template.definitionHash", { template: { key: "k", version: 1, definitionHash: "zz" } }, (f) => f.template?.definitionHash, "zz"],
  ["completion.showPdfActions", { completion: { showPdfActions: false } }, (f) => f.completion.showPdfActions, false],
  ["template.installedAt", { template: { key: "k", version: 1, installedAt: "2026-12-01" } }, (f) => f.template?.installedAt, "2026-12-01"],
  ["template.lockedAt", { template: { key: "k", version: 1, lockedAt: "2026-12-02" } }, (f) => f.template?.lockedAt, "2026-12-02"],
  ["template.key", { template: { key: "zz-ux-test", version: 1 } }, (f) => f.template?.key, "zz-ux-test"],
  ["fileNaming.pdfTemplate", { fileNaming: { pdfTemplate: "{date}" } }, (f) => f.fileNaming.pdfTemplate, "{date}"],
  ["aiParsing.customContext", { aiParsing: { customContext: "Made-up note." } }, (f) => f.aiParsing.customContext, "Made-up note."],
  ["aiParsing.enabled", { aiParsing: { enabled: true } }, (f) => f.aiParsing.enabled, true],
];

describe("readFormSettings reads every LIVE-KEYS key", () => {
  it("has a row for every LIVE-KEYS name", () => {
    const rowNames = LIVE_KEY_ROWS.map(([name]) => name);
    expect(LIVE_KEY_NAMES.filter((name) => !rowNames.includes(name))).toEqual([]);
  });

  it.each(LIVE_KEY_ROWS)("%s is read from the stored value", (_name, stored, read, expected) => {
    expect(read(readFormSettings(deepFreeze(stored)))).toEqual(expected);
  });
});
