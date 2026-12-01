import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";

const mocks = vi.hoisted(() => ({ writeAudit: vi.fn(async () => undefined) }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.writeAudit }));
vi.mock("@/lib/crypto/id-number/encrypt-id-number", () => ({ encryptIdNumber: (text: string) => "enc:" + text }));
vi.mock("@/lib/crypto/id-number/hash-id-number", () => ({ hashIdNumber: (text: string) => "hash:" + text }));

import { updateContactInTx } from "./update-contact-in-tx";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;
const saved = {
  id: "c1", contactType: "INDIVIDUAL", fullName: "Ann Tan", nationality: null, identificationType: "PASSPORT",
  idNumberHash: "hash:E1234567", idNumberEncrypted: "enc:E1234567", idNumberPrefix: "E", idNumberLast4: "4567",
};

function fakeTx() {
  const tx = {
    contact: {
      findFirst: vi.fn().mockResolvedValueOnce(saved).mockResolvedValue(null),
      update: vi.fn(async (args: { data: object }) => ({ ...saved, ...args.data })),
    },
  };
  return tx as unknown as ScopedTx;
}
const summary = () => (mocks.writeAudit.mock.calls[0] as unknown as [unknown, unknown, { summary: string }])[2].summary;

describe("updateContactInTx says the ID number changed only when it did", () => {
  beforeEach(() => mocks.writeAudit.mockClear());

  it("does not say so when the saved number is typed again, in any spacing or case", async () => {
    await updateContactInTx(fakeTx(), ctx, "c1", { idNumber: "e 1234567", identificationType: "PASSPORT" });
    expect(summary()).not.toContain("ID number changed");
  });
  it("says so when a different number is typed", async () => {
    await updateContactInTx(fakeTx(), ctx, "c1", { idNumber: "E7654321", identificationType: "PASSPORT" });
    expect(summary()).toContain("ID number changed");
  });
  it("never shows the number itself", async () => {
    await updateContactInTx(fakeTx(), ctx, "c1", { idNumber: "E7654321", identificationType: "PASSPORT" });
    expect(summary()).not.toContain("7654321");
  });
});
