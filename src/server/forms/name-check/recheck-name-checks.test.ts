import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ checkCompanyName: vi.fn() }));
vi.mock("./check-company-name", () => ({ checkCompanyName: mocks.checkCompanyName }));

import { recheckNameChecks } from "./recheck-name-checks";
import { nameCheckFieldKeys } from "./name-check-field-keys";
import { withNameCheckResults } from "./with-name-check-results";

const ctx = {} as Ctx;
const result = (name: string) => ({ name, available: true, assessment: "AVAILABLE" as const, checkedAt: "2026-12-22T00:00:00.000Z", dataAsOf: null, records: [], reasonCodes: [] });

describe("recheckNameChecks", () => {
  beforeEach(() => {
    mocks.checkCompanyName.mockReset().mockImplementation(async (_ctx: Ctx, name: string) => result(name));
  });

  it("checks each answered name again, marks it as the server's, and never trusts a browser result", async () => {
    const out = await recheckNameChecks(ctx, { company_name: "  ZZUXTEST PTE LTD " }, ["company_name"]);
    expect(mocks.checkCompanyName).toHaveBeenCalledWith(ctx, "ZZUXTEST PTE LTD", expect.any(Number));
    expect(out.company_name?.source).toBe("server");
  });

  it("checks nothing for an empty name, and nothing for a question that is not passed in (a hidden one)", async () => {
    const out = await recheckNameChecks(ctx, { company_name: "   ", hidden_name: "ZZUXTEST PTE LTD" }, ["company_name"]);
    expect(out).toEqual({});
    expect(mocks.checkCompanyName).not.toHaveBeenCalled();
  });

  it("does not check a one-character name; it is marked NOT_CHECKED and the form is not stopped", async () => {
    const out = await recheckNameChecks(ctx, { company_name: "Z" }, ["company_name"]);
    expect(out.company_name).toMatchObject({ assessment: "UNAVAILABLE", reasonCodes: ["NOT_CHECKED"], source: "server" });
    expect(mocks.checkCompanyName).not.toHaveBeenCalled();
  });

  it("does not check a name over 300 characters", async () => {
    const out = await recheckNameChecks(ctx, { company_name: "Z".repeat(301) }, ["company_name"]);
    expect(out.company_name?.reasonCodes).toEqual(["NOT_CHECKED"]);
    expect(mocks.checkCompanyName).not.toHaveBeenCalled();
  });

  it("gives all the names one shared time limit: a name reached after it is spent is not searched", async () => {
    let now = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    mocks.checkCompanyName.mockImplementation(async (_ctx: Ctx, name: string) => {
      now += 4_000;
      return result(name);
    });
    const out = await recheckNameChecks(ctx, { a: "ZZUXTEST ONE", b: "ZZUXTEST TWO", c: "ZZUXTEST THREE" }, ["a", "b", "c"]);
    vi.restoreAllMocks();
    expect(mocks.checkCompanyName.mock.calls.map((call) => call[2])).toEqual([5000, 1000]);
    expect(out.a?.assessment).toBe("AVAILABLE");
    expect(out.b?.assessment).toBe("AVAILABLE");
    expect(out.c).toMatchObject({ assessment: "UNAVAILABLE", reasonCodes: ["CHECK_TIMED_OUT"], source: "server" });
  });

  it("ignores a value that is not text", async () => {
    expect(await recheckNameChecks(ctx, { company_name: ["ZZUXTEST"] }, ["company_name"])).toEqual({});
  });
});

describe("nameCheckFieldKeys", () => {
  it("returns only the company name questions", () => {
    expect(nameCheckFieldKeys([
      { key: "company_name", type: "COMPANY_NAME_CHECK" },
      { key: "email", type: "SHORT_TEXT" },
      { key: "alt_name", type: "COMPANY_NAME_CHECK" },
    ])).toEqual(["company_name", "alt_name"]);
  });
});

describe("withNameCheckResults", () => {
  it("keeps the other metadata, such as idNumberMatch, and adds the results under nameCheckResults", () => {
    const out = withNameCheckResults({ idNumberMatch: { ok: true } }, { company_name: result("ZZUXTEST") as never });
    expect(out.idNumberMatch).toEqual({ ok: true });
    expect(Object.keys(out.nameCheckResults as object)).toEqual(["company_name"]);
  });

  it("with no results, leaves the metadata alone, and removes an old nameCheckResults", () => {
    expect(withNameCheckResults({ a: 1 }, {})).toEqual({ a: 1 });
    expect(withNameCheckResults({ a: 1, nameCheckResults: {} }, {})).toEqual({ a: 1 });
  });

  it("starts from an empty object when the metadata is not an object", () => {
    expect(withNameCheckResults(null, {})).toEqual({});
    expect(withNameCheckResults(["x"], { k: result("ZZUXTEST") as never }).nameCheckResults).toBeDefined();
  });
});
