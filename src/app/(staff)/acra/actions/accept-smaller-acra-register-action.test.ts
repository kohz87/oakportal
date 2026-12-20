import { beforeEach, describe, expect, it, vi } from "vitest";
import { PermissionError } from "@/lib/errors";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), accept: vi.fn(), start: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("@/server/acra/sync/accept-smaller-acra-register", () => ({ acceptSmallerAcraRegister: mocks.accept }));
vi.mock("@/server/acra/sync/start-acra-sync", () => ({ startAcraSync: mocks.start }));

import { acceptSmallerAcraRegisterAction } from "./accept-smaller-acra-register-action";

const ctx = { workspaceId: "ws-1" };
const REFUSAL = '[{"dataset":null,"previous":400,"kept":300}]';

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireCtx.mockResolvedValue(ctx);
  mocks.accept.mockResolvedValue({ ok: true });
  mocks.start.mockResolvedValue({ ok: true, message: "ACRA sync started." });
});

describe("acceptSmallerAcraRegisterAction", () => {
  it("accepts the refusal the person saw first, then starts the sync", async () => {
    const order: string[] = [];
    mocks.accept.mockImplementation(async () => (order.push("accept"), { ok: true }));
    mocks.start.mockImplementation(async () => (order.push("start"), { ok: true }));
    expect(await acceptSmallerAcraRegisterAction(REFUSAL)).toEqual({ ok: true });
    expect(order).toEqual(["accept", "start"]);
    expect(mocks.accept).toHaveBeenCalledWith(ctx, REFUSAL);
    expect(mocks.start).toHaveBeenCalledWith(ctx, { afterAccepting: true });
  });

  it("starts no sync when accepting is refused, and returns the reason", async () => {
    mocks.accept.mockResolvedValue({ ok: false, error: "There is no refused sync to accept." });
    expect(await acceptSmallerAcraRegisterAction(REFUSAL)).toEqual({ ok: false, error: "There is no refused sync to accept." });
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it("returns a permission error as a message, starts nothing, and rethrows anything else", async () => {
    mocks.accept.mockRejectedValue(new PermissionError("You do not have permission to update acra."));
    expect(await acceptSmallerAcraRegisterAction(REFUSAL)).toEqual({ ok: false, error: "You do not have permission to update acra." });
    expect(mocks.start).not.toHaveBeenCalled();
    mocks.accept.mockRejectedValue(new Error("boom"));
    await expect(acceptSmallerAcraRegisterAction(REFUSAL)).rejects.toThrow("boom");
  });
});
