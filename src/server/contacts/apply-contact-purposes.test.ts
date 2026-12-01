import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";

const mocks = vi.hoisted(() => ({ writeAudit: vi.fn(async () => undefined) }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.writeAudit }));

import { applyContactPurposes } from "./apply-contact-purposes";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;
const contact = { id: "c1", fullName: "Ann" };
const managed = ["Finance matters", "HR matters"];

// A contact whose main email holds emailPurposes and main phone phonePurposes (undefined: no such detail).
function fakeTx(emailPurposes?: string[], phonePurposes?: string[]) {
  const updates: { id: string; purposes: string[] }[] = [];
  const mains: Record<string, { id: string; purposes: string[] } | undefined> = {
    EMAIL: emailPurposes && { id: "email-1", purposes: emailPurposes },
    PHONE: phonePurposes && { id: "phone-1", purposes: phonePurposes },
  };
  const tx = {
    contactDetail: {
      findMany: vi.fn(async (args: { where: { detailType: string } }) => (mains[args.where.detailType] ? [mains[args.where.detailType]] : [])),
      update: vi.fn(async (args: { where: { id: string }; data: { purposes: string[] } }) => {
        updates.push({ id: args.where.id, purposes: args.data.purposes });
      }),
    },
  };
  return { tx: tx as unknown as ScopedTx, updates, findMany: tx.contactDetail.findMany };
}

describe("applyContactPurposes", () => {
  beforeEach(() => mocks.writeAudit.mockClear());

  it("touches nothing when nothing was toggled and no main detail changed", async () => {
    const { tx, updates, findMany } = fakeTx(["Finance matters"], []);
    await applyContactPurposes(tx, ctx, contact, { add: [], remove: [], all: ["Finance matters"], managed });
    expect(findMany).not.toHaveBeenCalled();
    expect(updates).toEqual([]);
  });

  it("adds and removes only what was toggled, keeping other purposes, and skips a detail it would not change", async () => {
    const { tx, updates } = fakeTx(["Billing", "Finance matters"], ["HR matters"]);
    await applyContactPurposes(tx, ctx, contact, { add: ["HR matters"], remove: ["Finance matters"] });
    expect(updates).toEqual([{ id: "email-1", purposes: ["Billing", "HR matters"] }]);
    expect(mocks.writeAudit).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a contact with no main email or phone", async () => {
    const none = fakeTx(undefined, undefined);
    await applyContactPurposes(none.tx, ctx, contact, { add: ["HR matters"], remove: [] });
    expect(none.updates).toEqual([]);
    expect(mocks.writeAudit).not.toHaveBeenCalled();
  });

  it("gives a main detail that this save changed every tick, and none of the unticked ones, keeping other purposes", async () => {
    const { tx, updates } = fakeTx(["Billing", "HR matters"], ["Finance matters"]);
    await applyContactPurposes(tx, ctx, contact, { add: [], remove: [], all: ["Finance matters"], managed }, { EMAIL: true });
    expect(updates).toEqual([{ id: "email-1", purposes: ["Billing", "Finance matters"] }]);
  });

  it("applies the ticks to a newly added main detail that has none yet", async () => {
    const { tx, updates } = fakeTx([], undefined);
    await applyContactPurposes(tx, ctx, contact, { add: [], remove: [], all: ["Finance matters", "HR matters"], managed }, { EMAIL: true });
    expect(updates).toEqual([{ id: "email-1", purposes: ["Finance matters", "HR matters"] }]);
  });
});
