import { describe, expect, it } from "vitest";
import { draftLeftOut } from "./draft-left-out";

const template = (id: string, more = {}) => ({ id, name: "Paper " + id, category: "LETTER", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false, ...more });
const companies = [{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd.", uen: "201812345K" }];

// Regression: a draft opened without its deleted templates and companies, and nobody was told.
describe("draftLeftOut", () => {
  it("says nothing when everything is there", () => {
    expect(draftLeftOut({ templateIds: ["t1"], companyIds: ["c1"] }, [template("t1")], companies)).toBeNull();
  });
  it("counts what is gone and names what cannot be used", () => {
    expect(draftLeftOut({ templateIds: ["t1", "w1", "gone"], companyIds: ["c1", "x", "y"] }, [template("t1"), template("w1", { wordTemplate: true, wordFileMissing: true })], companies)).toBe(
      "Left out of this draft: “Paper w1”, which cannot be used here now, 1 template deleted or switched off since and 2 companies deleted since. What was filled in for the rest is as you left it.",
    );
  });
});
