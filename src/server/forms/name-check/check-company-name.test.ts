import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ readRegisterState: vi.fn(), findRegisterCandidates: vi.fn(), warn: vi.fn() }));
vi.mock("./read-register-state", () => ({ readRegisterState: mocks.readRegisterState }));
vi.mock("./find-register-candidates", () => ({ findRegisterCandidates: mocks.findRegisterCandidates }));
vi.mock("@/lib/log/logger", () => ({ logger: { warn: mocks.warn, info: vi.fn(), error: vi.fn(), debug: vi.fn() } }));

import { checkCompanyName } from "./check-company-name";

const ctx = { userId: null, workspaceId: "ws-test", roleId: null, actor: "person", channel: "client-link", linkId: "form-test" } as unknown as Ctx;
const READY = { dataAsOf: "2026-12-21T00:00:00.000Z", entityCount: 12 };

describe("checkCompanyName", () => {
  beforeEach(() => {
    mocks.readRegisterState.mockReset().mockResolvedValue(READY);
    mocks.findRegisterCandidates.mockReset().mockResolvedValue({ rows: [], truncated: false });
    mocks.warn.mockReset();
  });

  it("returns AVAILABLE with the register's date when nothing matches", async () => {
    const result = await checkCompanyName(ctx, "  ZZUXTEST   PTE  LTD  ");
    expect(result.name).toBe("ZZUXTEST PTE LTD");
    expect(result.assessment).toBe("AVAILABLE");
    expect(result.available).toBe(true);
    expect(result.dataAsOf).toBe(READY.dataAsOf);
  });

  it("is never AVAILABLE for a name with nothing to compare (only ignored words, or no letters or digits)", async () => {
    for (const name of ["Holdings Group Pte Ltd", "Singapore", "中文公司"]) {
      const result = await checkCompanyName(ctx, name);
      expect([name, result.assessment, result.available, result.reasonCodes], name).toEqual([name, "UNAVAILABLE", false, ["NO_COMPARABLE_WORDS"]]);
    }
    expect(mocks.findRegisterCandidates).not.toHaveBeenCalled();
  });

  it("returns the matching company with its public facts only", async () => {
    mocks.findRegisterCandidates.mockResolvedValue({
      rows: [{ uen: "T00000020Z", entityName: "ZZUXTEST CONSULTING PTE. LTD.", entityStatus: "Live Company", entityType: "Local Company" }],
      truncated: false,
    });
    const result = await checkCompanyName(ctx, "ZZUXTEST CONSULTING");
    expect(result.assessment).toBe("IDENTICAL");
    expect(result.available).toBe(false);
    expect(Object.keys(result.records[0] ?? {}).sort()).toEqual(["entityName", "entityStatus", "matchType", "uen"]);
  });

  it("passes the time it may take to the register query", async () => {
    await checkCompanyName(ctx, "ZZUXTEST CONSULTING", 1500);
    expect(mocks.findRegisterCandidates).toHaveBeenCalledWith(ctx, "ZZUXTEST CONSULTING", 1500);
  });

  it("does not search the register for a restricted name", async () => {
    const result = await checkCompanyName(ctx, "ZZUXTEST INC");
    expect(result.assessment).toBe("REVIEW_REQUIRED");
    expect(mocks.findRegisterCandidates).not.toHaveBeenCalled();
  });

  it("is UNAVAILABLE, not a block, when the workspace has no register data yet", async () => {
    mocks.readRegisterState.mockResolvedValue({ dataAsOf: null, entityCount: 0 });
    const result = await checkCompanyName(ctx, "ZZUXTEST CONSULTING");
    expect(result.assessment).toBe("UNAVAILABLE");
    expect(result.reasonCodes).toEqual(["CHECK_UNAVAILABLE"]);
    expect(mocks.findRegisterCandidates).not.toHaveBeenCalled();
  });

  it("is UNAVAILABLE when there is no sync state at all", async () => {
    mocks.readRegisterState.mockResolvedValue(null);
    expect((await checkCompanyName(ctx, "ZZUXTEST CONSULTING")).assessment).toBe("UNAVAILABLE");
  });

  it("says the check timed out when the database stops the query, and logs no name", async () => {
    mocks.findRegisterCandidates.mockRejectedValue(new Error("canceling statement due to statement timeout ZZUXTEST CONSULTING"));
    const result = await checkCompanyName(ctx, "ZZUXTEST CONSULTING");
    expect(result.assessment).toBe("UNAVAILABLE");
    expect(result.reasonCodes).toEqual(["CHECK_TIMED_OUT"]);
    expect(JSON.stringify(mocks.warn.mock.calls)).not.toContain("ZZUXTEST");
  });

  it("never throws: a failed read is UNAVAILABLE and logs only the error's name and code", async () => {
    const failure = Object.assign(new Error("connection to ZZUXTEST CONSULTING refused"), { code: "P1001" });
    mocks.readRegisterState.mockRejectedValue(failure);
    const result = await checkCompanyName(ctx, "ZZUXTEST CONSULTING");
    expect(result.assessment).toBe("UNAVAILABLE");
    expect(result.reasonCodes).toEqual(["CHECK_UNAVAILABLE"]);
    expect(mocks.warn).toHaveBeenCalledWith("Company name check could not read the register", { errorName: "Error", errorCode: "P1001" });
    expect(JSON.stringify(mocks.warn.mock.calls)).not.toContain("ZZUXTEST");
  });

  it("is never AVAILABLE when the read was cut and nothing matched", async () => {
    mocks.findRegisterCandidates.mockResolvedValue({ rows: [], truncated: true });
    const result = await checkCompanyName(ctx, "ZZUXTEST GLOBAL");
    expect(result.assessment).toBe("UNAVAILABLE");
    expect(result.available).toBe(false);
    expect(result.reasonCodes).toEqual(["TOO_MANY_NAMES"]);
  });

  it("still reports an identical name when the read was cut", async () => {
    mocks.findRegisterCandidates.mockResolvedValue({
      rows: [{ uen: "T00000021Z", entityName: "ZZUXTEST GLOBAL PTE. LTD.", entityStatus: "Live Company", entityType: "Local Company" }],
      truncated: true,
    });
    expect((await checkCompanyName(ctx, "ZZUXTEST GLOBAL")).assessment).toBe("IDENTICAL");
  });
});
