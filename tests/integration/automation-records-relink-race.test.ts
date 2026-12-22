import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { loadCurrentValues } from "@/server/forms/load-current-values";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { settleAutoApply } from "@/server/intake/settle-auto-apply";
import { addMember } from "./helpers/add-member";
import { makeRecordCompany } from "./helpers/make-record-company";
import { nationalityItem } from "./helpers/nationality-item";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// An automatic write that lands while a person's link change is being saved (C review 2, finding 1). All names are made up.
vi.mock("@/server/forms/load-current-values", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/forms/load-current-values")>();
  return { loadCurrentValues: vi.fn(real.loadCurrentValues) };
});

const steps = recordsStepFixture();
afterAll(steps.clearWorkspaces);

// Runs `during` once, between the link change's read of the item and its write.
async function meanwhile(during: () => Promise<unknown>) {
  const real = (await vi.importActual<typeof import("@/server/forms/load-current-values")>("@/server/forms/load-current-values")).loadCurrentValues;
  vi.mocked(loadCurrentValues).mockImplementationOnce(async (...args) => {
    await during();
    return real(...args);
  });
}

async function scene(label: string) {
  const item = await nationalityItem(steps, label);
  const company = await makeRecordCompany(item.fx.workspaceId, "ZZ UX TEST " + label + " Pte Ltd");
  const person = await addMember(item.fx.workspaceId, [["intake", "APPROVE"]]);
  const relink = () => linkProposalRecord(person.ctx, { proposalId: item.proposal.id, companyId: company.id });
  const changes = async () => (await db.proposal.findFirstOrThrow({ where: { id: item.proposal.id } })).changes as Record<string, unknown>;
  return { ...item, relink, changes };
}

describe("a link changed at the moment an automation writes", () => {
  it("is refused when the automation has just claimed a field, and keeps the claim", async () => {
    const { claim, relink, changes } = await scene("race-claim");
    await meanwhile(claim);

    await expect(relink()).rejects.toThrow("filling in this item");

    expect((await changes()).autoClaim).toBeDefined();
  });

  it("keeps the mark of a write that has just been settled", async () => {
    const { claim, relink, changes, made, proposal, contact, field } = await scene("race-settle");
    await claim();
    await meanwhile(() =>
      settleAutoApply(made.adapterInput.ctx, {
        claim: made.adapterInput.claim,
        proposalId: proposal.id,
        links: { companyId: null, contactId: contact.id },
        written: [{ id: field.id, fieldKey: field.fieldKey }],
        released: [],
      }),
    );

    await relink();

    expect((await changes()).autoAppliedFieldIds).toEqual([field.id]);
    expect((await changes()).autoClaim).toBeUndefined();
  });
});
