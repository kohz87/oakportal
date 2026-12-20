import { describe, expect, it } from "vitest";
import type { PublicFormField } from "./public-form-view";
import { pageProblemKeys } from "./page-problem-keys";

const field = (key: string, isIdNumber = false, isRequired = false) => ({ key, isIdNumber, isRequired }) as PublicFormField;
const page = new Set(["name", "pid"]);

describe("pageProblemKeys", () => {
  it("counts an entry's error against its question on the page, once", () => {
    expect(pageProblemKeys({ "name#0": "Required", "name#2": "Required", other: "x" }, [], {}, page)).toEqual(["name"]);
  });
  it("holds the person on an ID number cleared inside an entry", () => {
    const answers = { pid: ["", { masked: "Not valid, asked again", cleared: true }] };
    expect(pageProblemKeys({}, [field("pid", true)], answers, page)).toEqual(["pid"]);
    expect(pageProblemKeys({}, [field("pid", true)], { pid: [{ masked: "S****567A", encrypted: "x" }] }, page)).toEqual([]);
  });
  it("holds the person on an ID dropped for an out-of-date page, once marked", () => {
    const answers = { pid: [{ masked: "Saved ID dropped, asked again", cleared: true }] };
    expect(pageProblemKeys({}, [field("pid", true)], answers, page)).toEqual(["pid"]);
  });

});
