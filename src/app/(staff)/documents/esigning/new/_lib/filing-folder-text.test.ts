import { describe, expect, it } from "vitest";
import { filingFolderText } from "./filing-folder-text";

describe("filingFolderText", () => {
  const linkedFolders = { c1: "0. ZZ Client Files › Kopi Lane Holdings Pte. Ltd" };
  it("names the company's linked folder and the year", () => {
    expect(filingFolderText({ companyId: "c1", linkedFolders, year: 2027 })).toBe("0. ZZ Client Files › Kopi Lane Holdings Pte. Ltd › Signed documents › 2027");
  });
  it("says Ad hoc signing for a company with no linked folder, or no company", () => {
    expect(filingFolderText({ companyId: "c2", linkedFolders, year: 2027 })).toBe("Ad hoc signing › 2027");
    expect(filingFolderText({ companyId: null, linkedFolders, year: 2027 })).toBe("Ad hoc signing › 2027");
  });
});
