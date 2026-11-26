import { describe, expect, it } from "vitest";
import { compareFields } from "../../../scripts/migration/verify/compare/compare-fields";

const base = {
  table: "Company",
  id: "co_1",
  sources: { paidUpCapitalCents: "paidUpCapitalAmount", idNumberHash: "identificationNumber" },
  presenceOnly: new Set<string>(),
  ignore: new Set<string>(["idNumberEncrypted"]),
};

describe("compareFields", () => {
  it("returns nothing when every mapped field matches", () => {
    const findings = compareFields({
      ...base,
      expected: { name: "Harbourline Logistics", paidUpCapitalCents: BigInt(100000), idNumberEncrypted: "random-iv" },
      source: { name: "Harbourline Logistics", paidUpCapitalAmount: "1000.00" },
      target: { name: "Harbourline Logistics", paidUpCapitalCents: BigInt(100000) },
    });
    expect(findings).toEqual([]);
  });

  it("reports a mismatch with the source and target values", () => {
    const findings = compareFields({
      ...base,
      expected: { name: "Harbourline Logistics" },
      source: { name: "Harbourline Logistics" },
      target: { name: "Harbourline Logstics" },
    });
    // Text is never printed (S6): only its length and a tag.
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ table: "Company", id: "co_1", field: "name", kind: "mismatch", note: null });
    expect(findings[0]?.source).toMatch(/^\[text, 21 chars, tag [0-9a-f]{10}\]$/);
    expect(findings[0]?.target).toMatch(/^\[text, 20 chars, tag [0-9a-f]{10}\]$/);
    expect(JSON.stringify(findings)).not.toContain("Harbourline");
  });

  it("masks secret fields in the output", () => {
    const findings = compareFields({
      ...base,
      expected: { idNumberHash: "aaa" },
      source: { identificationNumber: "S1234567D" },
      target: { idNumberHash: "bbb" },
    });
    expect(findings[0]?.source).toBe("[masked]");
    expect(findings[0]?.target).toBe("[masked]");
  });

  it("compares a user link by presence only", () => {
    const findings = compareFields({
      ...base,
      presenceOnly: new Set(["ownerUserId"]),
      expected: { ownerUserId: "source-user" },
      source: { ownerUserId: "source-user" },
      target: { ownerUserId: "existing-user" },
    });
    expect(findings).toEqual([]);
  });

  it("skips ignored and not-compared fields", () => {
    const findings = compareFields({
      ...base,
      expected: { updatedAt: new Date(0), accessTokenHash: "x" },
      source: {},
      target: { updatedAt: new Date(1), accessTokenHash: "y" },
    });
    expect(findings).toEqual([]);
  });
});
