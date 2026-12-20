import { describe, expect, it } from "vitest";
import { readNotificationSettings } from "@/lib/forms/settings/read-notification-settings";

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const DEFAULTS = { completionRecipientEmails: [], attachmentMode: "attachments", enabled: false };

describe("readNotificationSettings", () => {
  it("gives the defaults when the section is missing", () => {
    expect(readNotificationSettings({})).toEqual(DEFAULTS);
  });

  it.each([
    ["a text", "a@example.com"],
    ["a number", 5],
    ["null", null],
    ["a record", { 0: "a@example.com" }],
  ])("gives an empty recipient list for %s", (_label, value) => {
    expect(readNotificationSettings({ notifications: { completionRecipientEmails: value } }).completionRecipientEmails).toEqual(
      [],
    );
  });

  it.each([
    ["a list with a good email", [" A@Example.com "], ["a@example.com"]],
    ["repeats that differ only in case", ["a@example.com", "A@EXAMPLE.COM"], ["a@example.com"]],
    ["an invalid email", ["not-an-email"], []],
    ["a mix of good, bad and non-text", ["b@example.com", "x", 3, null, "c@example.com"], ["b@example.com", "c@example.com"]],
    ["blank items", ["  ", "d@example.com"], ["d@example.com"]],
  ])("reads the recipient list for %s", (_label, stored, expected) => {
    expect(readNotificationSettings({ notifications: { completionRecipientEmails: stored } }).completionRecipientEmails).toEqual(
      expected,
    );
  });

  it("keeps the attachment mode when it is link_only", () => {
    expect(readNotificationSettings({ notifications: { attachmentMode: "link_only" } }).attachmentMode).toBe("link_only");
  });

  it.each([
    ["another case", "LINK_ONLY"],
    ["a value with spaces", " link_only"],
    ["an unknown value", "email"],
    ["a number", 1],
    ["null", null],
  ])("gives attachments for %s", (_label, value) => {
    expect(readNotificationSettings({ notifications: { attachmentMode: value } }).attachmentMode).toBe("attachments");
  });

  it.each([
    ["missing", undefined, false],
    ["the text true", "true", false],
    ["a number 1", 1, false],
    ["false", false, false],
    ["true", true, true],
  ])("sets enabled for %s", (_label, value, expected) => {
    const stored = value === undefined ? {} : { staffEmailEnabled: value };
    expect(readNotificationSettings({ notifications: stored }).enabled).toBe(expected);
  });

  // imported notifications never turn mail on. A future change that does will fail these cases.
  it("keeps imported notifications off: recipients and link mode set, no staffEmailEnabled", () => {
    const imported = deepFreeze({
      notifications: { completionRecipientEmails: ["staff@example.com"], attachmentMode: "link_only" },
    });
    const read = readNotificationSettings(imported);
    expect(read.enabled).toBe(false);
    expect(read.completionRecipientEmails).toEqual(["staff@example.com"]);
    expect(read.attachmentMode).toBe("link_only");
  });

  it("keeps mail off when staffEmailEnabled is the text true", () => {
    expect(readNotificationSettings(deepFreeze({ notifications: { staffEmailEnabled: "true" } })).enabled).toBe(false);
  });

  it("turns mail on only when staffEmailEnabled is true", () => {
    expect(readNotificationSettings(deepFreeze({ notifications: { staffEmailEnabled: true } })).enabled).toBe(true);
  });

  it.each([null, undefined, "text", 42, []])("never throws and gives the defaults for %j", (raw) => {
    expect(readNotificationSettings(deepFreeze(raw))).toEqual(DEFAULTS);
  });

  it("gives the defaults for a section full of garbage", () => {
    const garbage = deepFreeze({
      notifications: { completionRecipientEmails: 7, attachmentMode: {}, staffEmailEnabled: [] },
    });
    expect(readNotificationSettings(garbage)).toEqual(DEFAULTS);
  });
});
