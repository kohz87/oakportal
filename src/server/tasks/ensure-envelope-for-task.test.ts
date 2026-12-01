import { describe, expect, it } from "vitest";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";
import { ensureEnvelopeForTask } from "./ensure-envelope-for-task";

function txWith(row: { companyId: string | null } | null) {
  const where: unknown[] = [];
  const tx = { esigningEnvelope: { findFirst: async (args: { where: unknown }) => { where.push(args.where); return row; } } } as unknown as ScopedTx;
  return { tx, where };
}

describe("ensureEnvelopeForTask", () => {
  it("accepts a live envelope of the task company", async () => {
    const { tx, where } = txWith({ companyId: "c1" });
    await expect(ensureEnvelopeForTask(tx, "e1", "c1")).resolves.toBeUndefined();
    expect(where[0]).toEqual({ id: "e1", deletedAt: null });
  });
  it("refuses an envelope that is not found (wrong ID, removed, or another workspace)", async () => {
    const { tx } = txWith(null);
    await expect(ensureEnvelopeForTask(tx, "e1", "c1")).rejects.toMatchObject({ fieldErrors: { recordId: ["No e-signing envelope has that ID."] } });
  });
  it("refuses another company's envelope", async () => {
    const { tx } = txWith({ companyId: "c2" });
    await expect(ensureEnvelopeForTask(tx, "e1", "c1")).rejects.toBeInstanceOf(ValidationError);
  });
  it("accepts any envelope on an internal task", async () => {
    const { tx } = txWith({ companyId: "c2" });
    await expect(ensureEnvelopeForTask(tx, "e1", null)).resolves.toBeUndefined();
  });
});
