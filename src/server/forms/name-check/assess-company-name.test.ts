import { describe, expect, it } from "vitest";
import { assessCompanyName } from "./assess-company-name";
import type { RegisterCandidate } from "./find-register-candidates";

// Made-up register rows (ZZ UX TEST). Only local and foreign companies that are alive may ever be returned.
const row = (uen: string, entityName: string, extra: Partial<RegisterCandidate> = {}): RegisterCandidate => ({
  uen,
  entityName,
  entityStatus: "Live Company",
  entityType: "Local Company",
  ...extra,
});

describe("assessCompanyName", () => {
  it("is AVAILABLE with no records when no row matches", () => {
    const outcome = assessCompanyName("ZZUXTEST PTE LTD", [row("T00000001Z", "ZZ UX OTHER CORPORATION")]);
    expect(outcome).toEqual({ assessment: "AVAILABLE", records: [], reasonCodes: [] });
  });

  it("is IDENTICAL when a live local company has the same key", () => {
    const outcome = assessCompanyName("ZZUXTEST CONSULTING PTE LTD", [row("T00000002Z", "ZZUXTEST CONSULTING PTE. LTD.")]);
    expect(outcome.assessment).toBe("IDENTICAL");
    expect(outcome.reasonCodes).toEqual(["IDENTICAL_AFTER_ACRA_NORMALIZATION"]);
    expect(outcome.records).toEqual([
      { uen: "T00000002Z", entityName: "ZZUXTEST CONSULTING PTE. LTD.", entityStatus: "Live Company", matchType: "IDENTICAL" },
    ]);
  });

  it("is SIMILAR_WARNING when only a family word differs", () => {
    const outcome = assessCompanyName("ZZUXTEST CONSULTANT", [row("T00000003Z", "ZZUXTEST CONSULTING")]);
    expect(outcome.assessment).toBe("SIMILAR_WARNING");
    expect(outcome.reasonCodes).toEqual(["CURATED_LEXICAL_FAMILY_MATCH"]);
  });

  it("gives identical priority over similar, and lists identical records first", () => {
    const outcome = assessCompanyName("ZZUXTEST CONSULTING", [
      row("T00000004Z", "ZZUXTEST CONSULTANT"),
      row("T00000005Z", "ZZUXTEST CONSULTING PTE LTD"),
    ]);
    expect(outcome.assessment).toBe("IDENTICAL");
    expect(outcome.records.map((record) => record.matchType)).toEqual(["IDENTICAL", "SIMILAR_WARNING"]);
  });

  it("never returns a struck-off, other-type, or status-less row, even when its name matches", () => {
    const outcome = assessCompanyName("ZZUXTEST CONSULTING", [
      row("T00000006Z", "ZZUXTEST CONSULTING PTE LTD", { entityStatus: "Struck Off" }),
      row("T00000007Z", "ZZUXTEST CONSULTING PTE LTD", { entityType: "Limited Liability Partnership" }),
      row("T00000008Z", "ZZUXTEST CONSULTING PTE LTD", { entityStatus: "na" }),
      row("T00000009Z", "ZZUXTEST CONSULTING PTE LTD", { entityStatus: "" }),
    ]);
    expect(outcome).toEqual({ assessment: "AVAILABLE", records: [], reasonCodes: [] });
  });

  it("counts one company once when its UEN repeats", () => {
    const outcome = assessCompanyName("ZZUXTEST CONSULTING", [
      row("T00000010Z", "ZZUXTEST CONSULTING PTE LTD"),
      row("T00000010Z", "ZZUXTEST CONSULTING PTE LTD"),
    ]);
    expect(outcome.records).toHaveLength(1);
  });

  it("returns at most ten records", () => {
    const rows = Array.from({ length: 14 }, (_, index) => row("T0000" + String(100 + index) + "Z", "ZZUXTEST CONSULTANT"));
    expect(assessCompanyName("ZZUXTEST CONSULTING", rows).records).toHaveLength(10);
  });

  it("is REVIEW_REQUIRED for a restricted word, with no records, whatever the register holds", () => {
    const outcome = assessCompanyName("ZZUXTEST INC", [row("T00000011Z", "ZZUXTEST INC")]);
    expect(outcome).toEqual({ assessment: "REVIEW_REQUIRED", records: [], reasonCodes: ["RESTRICTED_OR_PROHIBITED_TERM"] });
  });
});
