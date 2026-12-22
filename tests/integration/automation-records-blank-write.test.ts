import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { updateCompany } from "@/server/companies/update-company";
import { updateContact } from "@/server/contacts/update-contact";
import { autoApplyProposal } from "@/server/intake/auto-apply-proposal";
import { getIntakeItem } from "@/server/intake/get-intake-item";
import { addMember } from "./helpers/add-member";
import { makeRecordCompany } from "./helpers/make-record-company";
import { nationalityItem } from "./helpers/nationality-item";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// The "still blank" check, the step's hold and the record write are one locked transaction (C review 5, finding 1). Each test changes
// something just before that transaction starts. All names are made up.
vi.mock("@/server/contacts/update-contact", async (original) => {
  const real = await original<typeof import("@/server/contacts/update-contact")>();
  return { updateContact: vi.fn(real.updateContact) };
});
vi.mock("@/server/companies/update-company", async (original) => {
  const real = await original<typeof import("@/server/companies/update-company")>();
  return { updateCompany: vi.fn(real.updateCompany) };
});

const steps = recordsStepFixture();
afterAll(steps.clearWorkspaces);

const realContactUpdate = async () => (await vi.importActual<typeof import("@/server/contacts/update-contact")>("@/server/contacts/update-contact")).updateContact;
const realCompanyUpdate = async () => (await vi.importActual<typeof import("@/server/companies/update-company")>("@/server/companies/update-company")).updateCompany;

// Makes a person's save that has written its row and commits only after the automatic write has started on it.
async function saveStillOpen(write: (tx: Prisma.TransactionClient) => Promise<unknown>): Promise<{ done: Promise<unknown> }> {
  let saved: Promise<unknown> = Promise.resolve();
  await new Promise<void>((written, failed) => {
    saved = db.$transaction(async (tx) => {
      await write(tx);
      written();
      await new Promise((done) => setTimeout(done, 500));
    });
    saved.catch(failed);
  });
  return { done: saved };
}

type Item = Awaited<ReturnType<typeof nationalityItem>>;

const run = ({ made, proposal }: Pick<Item, "made" | "proposal">) =>
  autoApplyProposal(made.adapterInput.ctx, { proposalId: proposal.id, mode: "fill_blank", effectKey: made.effectKey, claim: made.adapterInput.claim });

// The field is back with a person: undecided, not marked, and showing the saved value once the item is opened.
async function expectHandedBack(item: Pick<Item, "fx" | "proposal">, fieldId: string, saved: string) {
  expect((await db.proposalField.findFirstOrThrow({ where: { id: fieldId } })).decision).toBe("PENDING");
  const changes = (await db.proposal.findFirstOrThrow({ where: { id: item.proposal.id } })).changes as { autoAppliedFieldIds?: string[] };
  expect(changes.autoAppliedFieldIds ?? []).not.toContain(fieldId);
  const person = await addMember(item.fx.workspaceId, [["intake", "APPROVE"], ["intake", "READ"], ["contacts", "READ"], ["companies", "READ"]]);
  const view = await getIntakeItem(person.ctx, { proposalId: item.proposal.id });
  expect(view?.fields.find((each) => each.id === fieldId)).toMatchObject({ currentValue: saved, filledByAutomation: false });
}

// The same item turned into a company one: the step linked only the company, so only the industry code is its to fill.
async function codeItem(label: string) {
  const item = await nationalityItem(steps, label);
  const company = await makeRecordCompany(item.fx.workspaceId, "ZZ UX TEST Saved Co Pte Ltd");
  const code = await db.proposalField.update({
    where: { id: (await db.proposalField.findFirstOrThrow({ where: { proposalId: item.proposal.id, fieldKey: "company.name" } })).id },
    data: { fieldKey: "company.primarySsicCode", label: "Main industry code", incomingValue: "62010" },
  });
  await db.proposal.update({ where: { id: item.proposal.id }, data: { companyId: company.id, changes: { flags: [], linkedCompanyByAutomation: item.made.effectKey } } });
  return { item, company, code };
}

describe("a value saved just before the automatic write", () => {
  it("is kept on the contact", async () => {
    const item = await nationalityItem(steps, "blank-contact");
    const real = await realContactUpdate();
    vi.mocked(updateContact).mockImplementationOnce(async (...args) => {
      await db.contact.update({ where: { id: item.contact.id }, data: { nationality: "Malaysian" } });
      return real(...args);
    });

    await expect(run(item)).rejects.toThrow("changed on the record");

    expect((await db.contact.findFirstOrThrow({ where: { id: item.contact.id } })).nationality).toBe("Malaysian");
    await expectHandedBack(item, item.field.id, "Malaysian");
  });

  it("is not counted as the automation's when it is the very value the step was about to write", async () => {
    const item = await nationalityItem(steps, "blank-same");
    const real = await realContactUpdate();
    vi.mocked(updateContact).mockImplementationOnce(async (...args) => {
      await db.contact.update({ where: { id: item.contact.id }, data: { nationality: "Singaporean" } });
      return real(...args);
    });

    await expect(run(item)).rejects.toThrow("changed on the record");

    await expectHandedBack(item, item.field.id, "Singaporean");
  });

  it("is kept on the company", async () => {
    const { item, company, code } = await codeItem("blank-company");
    const real = await realCompanyUpdate();
    vi.mocked(updateCompany).mockImplementationOnce(async (...args) => {
      await db.company.update({ where: { id: company.id }, data: { primarySsicCode: "47110" } });
      return real(...args);
    });

    await expect(run(item)).rejects.toThrow("changed on the record");

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("47110");
    await expectHandedBack(item, code.id, "47110");
  });
});

describe("a save still open when the automatic write starts", () => {
  it("is waited for and kept on the contact", async () => {
    const item = await nationalityItem(steps, "blank-open-contact");
    const real = await realContactUpdate();
    vi.mocked(updateContact).mockImplementationOnce(async (...args) => {
      const save = await saveStillOpen((tx) => tx.contact.update({ where: { id: item.contact.id }, data: { nationality: "Malaysian" } }));
      try {
        return await real(...args);
      } finally {
        await save.done;
      }
    });

    await expect(run(item)).rejects.toThrow("changed on the record");

    expect((await db.contact.findFirstOrThrow({ where: { id: item.contact.id } })).nationality).toBe("Malaysian");
  });

  it("is waited for and kept on the company", async () => {
    const { item, company } = await codeItem("blank-open-company");
    const real = await realCompanyUpdate();
    vi.mocked(updateCompany).mockImplementationOnce(async (...args) => {
      const save = await saveStillOpen((tx) => tx.company.update({ where: { id: company.id }, data: { primarySsicCode: "47110" } }));
      try {
        return await real(...args);
      } finally {
        await save.done;
      }
    });

    await expect(run(item)).rejects.toThrow("changed on the record");

    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("47110");
  });
});

describe("a lease that runs out just before the automatic write", () => {
  it("stops the write: the hold is part of the write's transaction", async () => {
    const item = await nationalityItem(steps, "blank-lease");
    const real = await realContactUpdate();
    vi.mocked(updateContact).mockImplementationOnce(async (...args) => {
      await db.automationStepRun.update({ where: { id: item.made.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
      return real(...args);
    });

    await expect(run(item)).rejects.toThrow("no longer held");

    expect((await db.contact.findFirstOrThrow({ where: { id: item.contact.id } })).nationality).toBeNull();
  });
});
