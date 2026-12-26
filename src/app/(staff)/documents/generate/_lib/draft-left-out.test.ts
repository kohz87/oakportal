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
      "Left out of this draft: “Paper w1”, which cannot be used here now; 1 template deleted or switched off since; 2 companies deleted since. What was filled in for the rest is as you left it.",
    );
  });
  // The join with the recycle bin: one sentence for the draft, with the names the server knows.
  it("names each template once with why it cannot be used, and counts those nobody can name", () => {
    const bin = (id: string) => ({ id, name: "ZZ " + id, why: "bin" as const });
    const gone = [bin("a"), bin("b"), { id: "c", name: "ZZ c", why: "off" as const }, { id: "d", name: null, why: "gone" as const }];
    expect(draftLeftOut({ templateIds: ["t1", "a", "b", "c", "d"], companyIds: ["c1"] }, [template("t1")], companies, gone)).toBe(
      "Left out of this draft: “ZZ a” and “ZZ b”, which are in the recycle bin; “ZZ c”, which is turned off; 1 template deleted or switched off since. What was filled in for the rest is as you left it.",
    );
    // What the tab kept may name fewer templates than the draft on the server.
    expect(draftLeftOut({ templateIds: ["t1"], companyIds: ["c1"] }, [template("t1")], companies, gone)).toBeNull();
  });
});
