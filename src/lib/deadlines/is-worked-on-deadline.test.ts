import { describe, expect, it } from "vitest";
import { isWorkedOnDeadline } from "./is-worked-on-deadline";

describe("isWorkedOnDeadline", () => {
  it("is true for a date override, notes, or a linked task, each on its own", () => {
    expect(isWorkedOnDeadline({ dateOverridden: true, notes: null }, false)).toBe(true);
    expect(isWorkedOnDeadline({ dateOverridden: false, notes: "Client sent the accounts." }, false)).toBe(true);
    expect(isWorkedOnDeadline({ dateOverridden: false, notes: null }, true)).toBe(true);
  });
  it("is false for an untouched deadline or blank notes", () => {
    expect(isWorkedOnDeadline({ dateOverridden: false, notes: null }, false)).toBe(false);
    expect(isWorkedOnDeadline({ dateOverridden: false, notes: "   " }, false)).toBe(false);
  });
});
