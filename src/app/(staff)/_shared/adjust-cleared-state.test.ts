import { describe, expect, it } from "vitest";
import { adjustClearedState } from "./adjust-cleared-state";

const six = { ok: false as const, error: "6 fields need attention", fieldErrors: { a: ["x"], b: ["x"], c: ["x"], d: ["x"], e: ["x"], f: ["x"] } };

describe("adjustClearedState and a refusal that is not about fields", () => {
  it("keeps the refusal's own message when the last wrong field is fixed", () => {
    const state = { ok: false as const, error: "This company is archived.", fieldErrors: { a: ["Enter a."] } };
    expect(adjustClearedState(state, ["a"])).toEqual({ ok: false, error: "This company is archived.", fieldErrors: {} });
  });
  it("says all fixed when the message was only the field's own", () => {
    const state = { ok: false as const, error: "Enter a.", fieldErrors: { a: ["Enter a."] } };
    expect(adjustClearedState(state, ["a"]).error).toBe("All fixed. Save again to continue.");
  });
});

describe("adjustClearedState", () => {
  it("leaves a result alone when nothing was cleared, or the keys cleared are not in it", () => {
    expect(adjustClearedState(six, [])).toBe(six);
    expect(adjustClearedState(six, ["zzz"])).toBe(six);
  });
  it("drops exactly the keys cleared and lowers the count to the fields still wrong", () => {
    const next = adjustClearedState(six, ["a", "b"]);
    expect(next.error).toBe("4 fields need attention");
    expect(Object.keys(next.fieldErrors)).toEqual(["c", "d", "e", "f"]);
    expect(adjustClearedState(six, ["a", "b", "c", "d", "e"]).error).toBe("1 field needs attention");
  });
  it("never counts a key twice", () => {
    expect(adjustClearedState(six, ["a", "a", "a"]).error).toBe("5 fields need attention");
  });
  it("drops the whole failure once every field is cleared", () => {
    expect(adjustClearedState(six, ["a", "b", "c", "d", "e", "f"])).toEqual({ ok: false, error: "All fixed. Save again to continue.", fieldErrors: {} });
  });
  it("keeps a failure that is not about fields", () => {
    const refused = { ok: false as const, error: "This was changed by someone else.", fieldErrors: {} };
    expect(adjustClearedState(refused, ["a"])).toBe(refused);
  });
  it("keeps a message that is not a count while fields are still wrong, and drops the cleared key", () => {
    const one = { ok: false as const, error: "Enter a name.", fieldErrors: { name: ["Enter a name."], uen: ["Enter a valid UEN."] } };
    const next = adjustClearedState(one, ["uen"]);
    expect(next.error).toBe("Enter a name.");
    expect(next.fieldErrors).toEqual({ name: ["Enter a name."] });
  });
  it("passes null and success through", () => {
    expect(adjustClearedState(null, ["a"])).toBeNull();
    const ok = { ok: true as const };
    expect(adjustClearedState(ok, ["a"])).toBe(ok);
  });
});
