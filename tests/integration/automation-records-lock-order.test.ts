import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { applyProposal } from "@/server/intake/apply-proposal";
import { claimPendingProposal } from "@/server/intake/claim-pending-proposal";
import { rejectProposal } from "@/server/intake/reject-proposal";
import { addMember } from "./helpers/add-member";
import { nationalityItem } from "./helpers/nationality-item";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// An automation's claim that commits between a person's action starting and its lock on the item (C review 2, finding 2).
const hooks = vi.hoisted(() => ({ beforeLock: null as null | (() => Promise<unknown>) }));

// Runs the armed hook once inside the next transaction: after its first read of the item, or before its first write to it.
vi.mock("@/lib/db/scoped", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/db/scoped")>();
  const fire = async () => {
    const hook = hooks.beforeLock;
    hooks.beforeLock = null;
    await hook?.();
  };
  const watched = (tx: { proposal: Record<string, (args: unknown) => Promise<unknown>> }) =>
    new Proxy(tx, {
      get(target, key) {
        if (key !== "proposal") return Reflect.get(target, key);
        return new Proxy(target.proposal, {
          get(model, operation: string) {
            if (operation === "findFirst") {
              return async (args: unknown) => {
                const row = await model.findFirst(args);
                await fire();
                return row;
              };
            }
            if (operation === "updateMany") {
              return async (args: unknown) => {
                await fire();
                return model.updateMany(args);
              };
            }
            return Reflect.get(model, operation);
          },
        });
      },
    });
  return {
    getScopedDb: (...args: Parameters<typeof real.getScopedDb>) => {
      const client = real.getScopedDb(...args);
      return new Proxy(client, {
        get(target, key) {
          if (key !== "$transaction" || !hooks.beforeLock) return Reflect.get(target, key);
          return (fn: (tx: unknown) => unknown) => target.$transaction((tx) => fn(watched(tx as never)) as Promise<unknown>);
        },
      });
    },
  };
});

vi.mock("@/server/intake/claim-pending-proposal", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/intake/claim-pending-proposal")>();
  return { claimPendingProposal: vi.fn(real.claimPendingProposal) };
});

const steps = recordsStepFixture();
afterAll(steps.clearWorkspaces);

async function scene(label: string) {
  const item = await nationalityItem(steps, label);
  const person = await addMember(item.fx.workspaceId, [["intake", "APPROVE"], ["contacts", "READ"], ["contacts", "UPDATE"], ["companies", "UPDATE"]]);
  const row = () => db.proposalField.findFirstOrThrow({ where: { id: item.field.id } });
  const status = async () => (await db.proposal.findFirstOrThrow({ where: { id: item.proposal.id } })).status;
  return { ...item, person, row, status };
}

describe("a claim made just before a person's action locks the item", () => {
  it("refuses Reject all, and the claimed field stays accepted", async () => {
    const { claim, person, proposal, row, status } = await scene("order-reject");
    hooks.beforeLock = claim;

    await expect(rejectProposal(person.ctx, { proposalId: proposal.id })).rejects.toThrow("filling in this item");

    expect((await row()).decision).toBe("ACCEPTED");
    expect(await status()).toBe("PENDING");
  });

  it("refuses applyProposal, and the item stays open", async () => {
    const { claim, person, proposal, status } = await scene("order-apply");
    await db.proposalField.updateMany({ where: { proposalId: proposal.id, fieldKey: "company.name" }, data: { decision: "REJECTED" } });
    // The claim is refused once a person has decided a field, so it is made with the field still undecided.
    await db.proposalField.updateMany({ where: { proposalId: proposal.id }, data: { decision: "PENDING" } });
    const real = (await vi.importActual<typeof import("@/server/intake/claim-pending-proposal")>("@/server/intake/claim-pending-proposal")).claimPendingProposal;
    vi.mocked(claimPendingProposal).mockImplementationOnce(async (...args) => {
      await claim();
      await db.proposalField.updateMany({ where: { proposalId: proposal.id, fieldKey: "company.name" }, data: { decision: "REJECTED" } });
      await real(...args);
    });

    await expect(applyProposal(person.ctx, { proposalId: proposal.id })).rejects.toThrow("filling in this item");

    expect(await status()).toBe("PENDING");
  });
});
