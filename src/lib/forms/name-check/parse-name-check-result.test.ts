import { describe, expect, it } from "vitest";
import { parseNameCheckResult } from "./parse-name-check-result";
import { parseNameCheckResultMap } from "./parse-name-check-result-map";

const good = {
  name: "ZZUXTEST PTE LTD",
  assessment: "IDENTICAL",
  checkedAt: "2026-12-22T01:00:00.000Z",
  dataAsOf: "2026-12-21T00:00:00.000Z",
  records: [{ uen: "T00000030Z", entityName: "ZZUXTEST PTE. LTD.", entityStatus: "Live", matchType: "IDENTICAL" }],
  reasonCodes: ["IDENTICAL_AFTER_ACRA_NORMALIZATION"],
};

describe("parseNameCheckResult", () => {
  it("reads a stored result and keeps the matching company", () => {
    const parsed = parseNameCheckResult(good);
    expect(parsed).toMatchObject({ name: "ZZUXTEST PTE LTD", assessment: "IDENTICAL", available: false, dataAsOf: good.dataAsOf });
    expect(parsed?.records).toEqual([{ uen: "T00000030Z", entityName: "ZZUXTEST PTE. LTD.", entityStatus: "Live", matchType: "IDENTICAL" }]);
  });

  it("reads an old result with only an available flag, as Oakcloud did", () => {
    expect(parseNameCheckResult({ name: "ZZUXTEST", available: true, checkedAt: "x" })?.assessment).toBe("AVAILABLE");
    expect(parseNameCheckResult({ name: "ZZUXTEST", available: false, checkedAt: "x" })?.assessment).toBe("SIMILAR_WARNING");
  });

  it("refuses a result with no name, no date, an unknown assessment, or no assessment at all", () => {
    expect(parseNameCheckResult({ ...good, name: "" })).toBeNull();
    expect(parseNameCheckResult({ ...good, checkedAt: "" })).toBeNull();
    expect(parseNameCheckResult({ ...good, assessment: "LOOKS_FINE" })).toBeNull();
    expect(parseNameCheckResult({ name: "ZZUXTEST", checkedAt: "x" })).toBeNull();
  });

  it("refuses a value that is not an object", () => {
    expect(parseNameCheckResult("ZZUXTEST")).toBeNull();
    expect(parseNameCheckResult(["ZZUXTEST"])).toBeNull();
    expect(parseNameCheckResult(null)).toBeNull();
  });

  it("drops a reason code that is not a plain code, and drops a record with neither UEN nor name", () => {
    const parsed = parseNameCheckResult({
      ...good,
      reasonCodes: ["CHECK_UNAVAILABLE", "lower case", "<script>", 7],
      records: [{ uen: "", entityName: "" }, { uen: "T00000031Z" }],
    });
    expect(parsed?.reasonCodes).toEqual(["CHECK_UNAVAILABLE"]);
    expect(parsed?.records).toEqual([{ uen: "T00000031Z", entityName: "", entityStatus: "" }]);
  });

  it("keeps at most ten records", () => {
    const records = Array.from({ length: 15 }, (_, i) => ({ uen: "T" + i, entityName: "ZZ " + i }));
    expect(parseNameCheckResult({ ...good, records })?.records).toHaveLength(10);
  });

  it("keeps only a known source", () => {
    expect(parseNameCheckResult({ ...good, source: "server" })?.source).toBe("server");
    expect(parseNameCheckResult({ ...good, source: "other" })?.source).toBeUndefined();
  });
});

describe("parseNameCheckResultMap", () => {
  it("keeps the readable results by question and drops the rest", () => {
    const map = parseNameCheckResultMap({ company_name: good, broken: 5 });
    expect(Object.keys(map)).toEqual(["company_name"]);
  });

  it("reads nothing from a value that is not an object", () => {
    expect(parseNameCheckResultMap(["x"])).toEqual({});
    expect(parseNameCheckResultMap(undefined)).toEqual({});
  });
});
