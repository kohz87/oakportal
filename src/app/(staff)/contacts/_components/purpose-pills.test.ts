import { describe, expect, it } from "vitest";
import { purposePills } from "./purpose-pills";

describe("purposePills", () => {
  it("lists purposes then a label that adds something", () => {
    expect(purposePills({ label: "Work", purposes: ["Finance matters"] })).toEqual(["Finance matters", "Work"]);
  });

  it("does not repeat a label that is already a purpose", () => {
    expect(purposePills({ label: "Work", purposes: ["Work"] })).toEqual(["Work"]);
  });

  it("is empty with neither", () => {
    expect(purposePills({ label: null })).toEqual([]);
  });
});
