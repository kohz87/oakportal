import { describe, expect, it } from "vitest";
import { buildEnvelopeSearchWhere } from "./build-envelope-search-where";

const keys = (q: string) => buildEnvelopeSearchWhere(q)?.OR.map((clause) => Object.keys(clause)[0]);

describe("buildEnvelopeSearchWhere", () => {
  it("has no search for nothing typed", () => {
    expect(buildEnvelopeSearchWhere("")).toBeNull();
    expect(buildEnvelopeSearchWhere(null)).toBeNull();
  });
  it("matches title, company, document file names and signers", () => {
    expect(keys("loan")).toEqual(["title", "company", "documents", "recipients"]);
  });
  it("leaves file names out when the search holds an ID number", () => {
    expect(keys("S1234567A")).toEqual(["title", "company", "recipients"]);
    expect(keys("nric s1234567a")).toEqual(["title", "company", "recipients"]);
  });
  it("finds an envelope by its short reference, as shown or without the word", () => {
    for (const q of ["Ref AB12CD", "ab12cd"]) expect(buildEnvelopeSearchWhere(q)?.OR[0]).toEqual({ id: { endsWith: "ab12cd" } });
    expect(keys("loan")).not.toContain("id");
  });
  it("never matches a removed recipient", () => {
    expect(buildEnvelopeSearchWhere("tan")?.OR.at(-1)).toEqual({ recipients: { some: { name: { contains: "tan", mode: "insensitive" }, removedAt: null } } });
  });
});
