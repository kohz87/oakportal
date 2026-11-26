import { describe, expect, it } from "vitest";
import type { FinancialView } from "@/server/vault/financial/financial-types";
import { financialWriteMessage } from "./financial-write-message";

describe("financialWriteMessage", () => {
  it("says the done text when the change was made and 'Sent for approval' for a proposal", () => {
    const value = { updatedAt: "2026-11-04T01:02:03.000Z" } as FinancialView;
    expect(financialWriteMessage({ kind: "done", value }, "Saved.")).toEqual({ ok: true, message: "Saved.", updatedAt: value.updatedAt });
    expect(financialWriteMessage({ kind: "proposed", proposalId: "p1" }, "Saved.")).toEqual({ ok: true, message: "Sent for approval." });
  });
});
