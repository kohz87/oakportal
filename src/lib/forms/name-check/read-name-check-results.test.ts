import { describe, expect, it } from "vitest";
import { readNameCheckResults } from "./read-name-check-results";

const stored = { assessment: "AVAILABLE", available: true, name: "ZZ UX TEST ONE", checkedAt: "2026-12-21T05:00:00.000Z", reasonCodes: [], records: [], dataAsOf: "2026-12-21", source: "server" };

describe("readNameCheckResults", () => {
  it("reads the checks under nameCheckResults by question key, leaving other metadata alone", () => {
    const read = readNameCheckResults({ idNumberMatch: { x: 1 }, nameCheckResults: { company_name: stored, junk: "no" } });
    expect(Object.keys(read)).toEqual(["company_name"]);
    expect(read.company_name?.assessment).toBe("AVAILABLE");
  });
  it("gives nothing for missing or odd metadata", () => {
    for (const metadata of [null, undefined, "x", [], {}, { nameCheckResults: 5 }]) expect(readNameCheckResults(metadata)).toEqual({});
  });
});
