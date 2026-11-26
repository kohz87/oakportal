import { describe, expect, it } from "vitest";
import { accountCodeRule } from "../../scripts/migration/migrate/modules/money/account-code-rule";
import { parsePgArray } from "../../scripts/migration/migrate/transform/pg-array";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";

function ctxWith(live: string[]): MigrationContext {
  return { liveAccountCodes: new Set(live), codeCounters: new Map() } as unknown as MigrationContext;
}

describe("accountCodeRule (D-09)", () => {
  const rule = accountCodeRule();
  const transform = rule.transform as NonNullable<typeof rule.transform>;

  it("keeps the code of a live account", () => {
    expect(transform("1100", { deletedAt: null }, ctxWith(["1100"]))).toBe("1100");
  });

  it("keeps the code of a deleted account that does not clash", () => {
    expect(transform("1200", { deletedAt: new Date() }, ctxWith(["1100"]))).toBe("1200");
  });

  it("suffixes a deleted account whose code a live account uses", () => {
    const ctx = ctxWith(["1100"]);
    expect(transform("1100", { deletedAt: new Date() }, ctx)).toBe("1100~del-1");
    expect(transform("1100", { deletedAt: new Date() }, ctx)).toBe("1100~del-2");
  });
});

describe("parsePgArray", () => {
  it("reads enum array literals", () => {
    expect(parsePgArray("{}")).toEqual([]);
    expect(parsePgArray("{DIRECTOR,CEO}")).toEqual(["DIRECTOR", "CEO"]);
    expect(parsePgArray('{"A B"}')).toEqual(["A B"]);
  });
});
