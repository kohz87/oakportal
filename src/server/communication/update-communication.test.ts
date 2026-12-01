import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ findFirst: vi.fn(), update: vi.fn(), writeAudit: vi.fn(async () => undefined) }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ $transaction: async (run: (tx: unknown) => unknown) => run({ communication: { findFirst: mocks.findFirst, update: mocks.update } }) }),
}));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/permissions/assert-not-agent", () => ({ assertNotAgent: vi.fn() }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.writeAudit }));

import { updateCommunication } from "./update-communication";

const ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" } as unknown as Ctx;
// Logged at 14:05:42 (Singapore): the form shows 14:05, and a save that leaves the time alone must not drop the seconds.
const SAVED = new Date("2026-12-01T14:05:42+08:00");
const base = { communicationId: "m1", channel: "CALL", direction: "OUTBOUND", subject: "Hi", body: "Notes" };

describe("updateCommunication keeps the logged time unless it was moved by a minute or more", () => {
  beforeEach(() => {
    mocks.findFirst.mockReset().mockResolvedValue({ id: "m1", channel: "CALL", externalMessageId: null, sentAt: SAVED, createdAt: SAVED, companyId: "co1", direction: "OUTBOUND", subject: "Hi", body: "Old" });
    mocks.update.mockReset().mockImplementation(async (args: { data: object }) => ({ id: "m1", channel: "CALL", direction: "OUTBOUND", subject: "Hi", body: "Notes", companyId: "co1", fromUserId: null, sentAt: SAVED, createdAt: SAVED, ...args.data }));
    mocks.writeAudit.mockClear();
  });
  const sentAtOfUpdate = () => mocks.update.mock.calls[0][0].data.sentAt;

  it("leaves the time alone when the form posts the minute it showed", async () => {
    await updateCommunication(ctx, { ...base, sentAt: "2026-12-01T14:05" });
    expect("sentAt" in mocks.update.mock.calls[0][0].data).toBe(false);
  });
  it("leaves the time alone when no time is posted", async () => {
    await updateCommunication(ctx, base);
    expect("sentAt" in mocks.update.mock.calls[0][0].data).toBe(false);
  });
  it("moves the time when it differs by a minute", async () => {
    await updateCommunication(ctx, { ...base, sentAt: "2026-12-01T14:06" });
    expect(sentAtOfUpdate()).toEqual(new Date("2026-12-01T14:06:00+08:00"));
    expect((mocks.writeAudit.mock.calls[0] as unknown as [unknown, unknown, { summary: string }])[2].summary).toContain("changed when it happened");
  });
  it("moves the time when only the day differs", async () => {
    await updateCommunication(ctx, { ...base, sentAt: "2026-12-02T14:05" });
    expect(sentAtOfUpdate()).toEqual(new Date("2026-12-02T14:05:00+08:00"));
  });
});
