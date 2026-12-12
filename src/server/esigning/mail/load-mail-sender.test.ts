import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { loadMailSender } from "./load-mail-sender";

const firm = vi.hoisted(() => ({ name: "Kopi & Co", fails: false }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ esigningEnvelopeEvent: { findFirst: async () => null } }) }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: vi.fn() }));
vi.mock("@/lib/workspace/list-workspace-members", () => ({ listWorkspaceMembers: async () => [{ id: "u1", name: "Priya Nair" }] }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({
  getWorkspaceFirm: async () => {
    if (firm.fails) throw new Error("database away");
    return { name: firm.name };
  },
}));

const load = () => loadMailSender({ workspaceId: "w1" } as Ctx, { id: "e1", createdById: "u1" });

describe("loadMailSender", () => {
  beforeEach(() => {
    firm.name = "Kopi & Co";
    firm.fails = false;
  });

  it("names the sender and the firm", async () => {
    expect(await load()).toEqual({ senderName: "Priya Nair", firmName: "Kopi & Co" });
  });

  it("gives no firm name for a blank workspace name", async () => {
    firm.name = "  ";
    expect(await load()).toEqual({ senderName: "Priya Nair", firmName: null });
  });

  it("gives no names, and does not throw, when the lookup fails", async () => {
    firm.fails = true;
    expect(await load()).toEqual({ senderName: null, firmName: null });
  });
});
