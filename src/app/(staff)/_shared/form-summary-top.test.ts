import { describe, expect, it } from "vitest";
import { formSummaryTop } from "./form-summary-top";

describe("formSummaryTop", () => {
  it("says nothing before a save or after a good one", () => {
    expect(formSummaryTop(null, [])).toEqual([]);
    expect(formSummaryTop({ ok: true }, [])).toEqual([]);
  });
  it("counts two or more wrong fields", () => {
    const state = { ok: false, error: "2 fields need attention", fieldErrors: { a: ["x"], b: ["y"] } };
    expect(formSummaryTop(state, ["a", "b"])).toEqual(["2 fields need attention"]);
  });
  it("still says so for one wrong field shown beside its input", () => {
    const state = { ok: false, error: "Enter a name.", fieldErrors: { name: ["Enter a name."] } };
    expect(formSummaryTop(state, ["name"])).toEqual(["1 field needs attention"]);
  });
  it("keeps a message no field shows", () => {
    expect(formSummaryTop({ ok: false, error: "Could not save.", fieldErrors: {} }, [])).toEqual(["Could not save."]);
  });
  it("lists a field message the form does not show itself", () => {
    const state = { ok: false, error: "Enter a name.", fieldErrors: { name: ["Enter a name."] } };
    expect(formSummaryTop(state, [])).toEqual(["Enter a name."]);
  });
});
