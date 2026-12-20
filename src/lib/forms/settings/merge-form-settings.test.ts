import { describe, expect, it } from "vitest";
import type { FormSettingsPatch } from "@/lib/forms/settings/form-settings-patch-schema";
import { mergeFormSettings } from "@/lib/forms/settings/merge-form-settings";
import { readFormSettings } from "@/lib/forms/settings/read-form-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("mergeFormSettings", () => {
  it("keeps unknown keys inside a section when the patch changes another key", () => {
    const stored = deepFreeze({ drafts: { enabled: false, custom: 1 } });
    const out = mergeFormSettings(stored, { drafts: { enabled: true } });
    expect(out.drafts).toEqual({ enabled: true, custom: 1 });
  });

  it("keeps unknown top-level keys", () => {
    const out = mergeFormSettings(deepFreeze({ legacyThing: "x", hideLogo: true }), { hideFooter: true });
    expect(out).toEqual({ legacyThing: "x", hideLogo: true, hideFooter: true });
  });

  it("does not change the stored settings or the patch", () => {
    const stored = deepFreeze({ drafts: { enabled: false }, notifications: { completionRecipientEmails: ["a@example.com"] } });
    const patch: FormSettingsPatch = deepFreeze({ drafts: { enabled: true }, notifications: { completionRecipientEmails: ["B@example.com"] } });
    const snapshot = JSON.stringify([stored, patch]);
    const out = mergeFormSettings(stored, patch);
    expect(out).not.toBe(stored);
    expect(JSON.stringify([stored, patch])).toBe(snapshot);
  });

  it("removes a top-level key when the patch gives null", () => {
    const out = mergeFormSettings({ headingColor: "#1F3A5F", hideLogo: true }, { headingColor: null });
    expect(out).toEqual({ hideLogo: true });
  });

  it("removes a completion section that is equal to Oakcloud's default", () => {
    expect(mergeFormSettings({ completion: { reviewStep: true } }, { completion: { reviewStep: false, showPdfActions: true } })).toEqual({});
  });

  it("removes a completion section whose texts are all cleared", () => {
    expect(mergeFormSettings({ completion: { reviewTitle: "Check" } }, { completion: { reviewTitle: null } })).toEqual({});
  });

  it("keeps a completion section that is not the default", () => {
    expect(mergeFormSettings({}, { completion: { reviewStep: true } })).toEqual({ completion: { reviewStep: true } });
    expect(mergeFormSettings({}, { completion: { showPdfActions: false } })).toEqual({ completion: { showPdfActions: false } });
  });

  it("keeps a completion section with an unknown key, so nothing is lost", () => {
    const out = mergeFormSettings({ completion: { reviewStep: false, note: "kept" } }, { completion: { showPdfActions: true } });
    expect(out).toEqual({ completion: { reviewStep: false, note: "kept", showPdfActions: true } });
  });

  it("writes drafts.enabled with the same value as a saveAndContinue patch, keeping the other draft keys", () => {
    const out = mergeFormSettings({ drafts: { enabled: true, autoDeleteDays: 30 } }, { saveAndContinue: false });
    expect(out.saveAndContinue).toBe(false);
    expect(out.drafts).toEqual({ enabled: false, autoDeleteDays: 30 });
    expect(readFormSettings(out).drafts.enabled).toBe(false);
  });

  it("writes saveAndContinue with the same value as drafts.enabled", () => {
    expect(mergeFormSettings({}, { drafts: { enabled: false } })).toEqual({
      drafts: { enabled: false },
      saveAndContinue: false,
    });
    expect(mergeFormSettings({ saveAndContinue: false }, { drafts: { enabled: true } }).saveAndContinue).toBe(true);
  });

  it("stores recipient emails lower-cased and deduped", () => {
    const out = mergeFormSettings({}, { notifications: { completionRecipientEmails: [" A@Example.com ", "a@example.com", "b@example.com"] } });
    expect(out.notifications).toEqual({ completionRecipientEmails: ["a@example.com", "b@example.com"] });
  });

  it("removes a section that ends empty", () => {
    expect(mergeFormSettings({ responseTable: {} }, { responseTable: {} })).toEqual({});
    expect(mergeFormSettings({ responseTable: { columnOrder: ["a"] }, headingColor: "#1F3A5F" }, { headingColor: null })).toEqual({
      responseTable: { columnOrder: ["a"] },
    });
  });

  it("gives an equal copy for an empty patch", () => {
    const stored = { hideLogo: true, drafts: { enabled: false } };
    const out = mergeFormSettings(stored, {});
    expect(out).toEqual(stored);
    expect(out).not.toBe(stored);
  });

  it.each(["junk", []])("treats a stored %j as an empty settings object", (stored) => {
    expect(mergeFormSettings(stored, { hideLogo: true })).toEqual({ hideLogo: true });
  });

  it("merges and then reads back the patched values", () => {
    const merged = mergeFormSettings(
      { legacy: 1, i18n: { defaultLocale: "zh", enabledLocales: ["en"] } },
      {
        drafts: { enabled: false, autoDeleteDays: 30 },
        notifications: { completionRecipientEmails: ["Staff@Example.com"], staffEmailEnabled: true },
        headingColor: "#1f3a5f",
      },
    );
    const read = readFormSettings(merged);
    expect(read.saveAndContinue).toBe(false);
    expect(read.drafts).toEqual({ enabled: false, autoDeleteDays: 30 });
    expect(read.notifications).toEqual({ completionRecipientEmails: ["staff@example.com"], attachmentMode: "attachments", enabled: true });
    expect(read.i18n.defaultLocale).toBe("zh");
    expect(read.appearance.headingColor).toBe("#1F3A5F");
  });
});
