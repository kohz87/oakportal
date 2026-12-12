import { describe, expect, it } from "vitest";
import { isDraftEdit } from "./is-draft-edit";

const sent = new Date("2026-11-01T09:00:00Z");

describe("isDraftEdit", () => {
  it("is a draft edit before the first send", () => {
    expect(isDraftEdit("CORRECTED", "fields", new Date("2026-11-01T08:59:00Z"), sent)).toBe(true);
  });
  it("is a draft edit when the envelope was never sent", () => {
    expect(isDraftEdit("CORRECTED", "recipients", new Date("2026-11-01T08:59:00Z"), null)).toBe(true);
  });
  it("is a correction once the envelope has been sent", () => {
    expect(isDraftEdit("CORRECTED", "fields", new Date("2026-11-01T09:01:00Z"), sent)).toBe(false);
    expect(isDraftEdit("CORRECTED", null, sent, sent)).toBe(false);
  });
  it("never counts an unlock, an email fix or another action", () => {
    expect(isDraftEdit("CORRECTED", "unlocked", new Date("2026-11-01T08:00:00Z"), null)).toBe(false);
    expect(isDraftEdit("CORRECTED", "email", new Date("2026-11-01T08:00:00Z"), null)).toBe(false);
    expect(isDraftEdit("CORRECTED", "expiry_changed", new Date("2026-11-01T08:00:00Z"), null)).toBe(false);
    expect(isDraftEdit("CORRECTED", "reminders_changed", new Date("2026-11-01T08:00:00Z"), null)).toBe(false);
    expect(isDraftEdit("CREATED", null, new Date("2026-11-01T08:00:00Z"), null)).toBe(false);
  });
});
