import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { claimStepRuns } from "@/server/automations/run/claim-step-runs";
import { holdStepClaim } from "@/server/automations/run/hold-step-claim";
import { AUTOMATION_LEASE_MS } from "@/server/automations/run/automation-run-constants";
import { contactApplier } from "@/server/intake/appliers/contact-applier";
import { companyProfileApplier } from "@/server/intake/appliers/company-profile-applier";
import { addMember } from "./helpers/add-member";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordCompany } from "./helpers/make-record-company";
import { makeRecordContact } from "./helpers/make-record-contact";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Two guarantees under the automation's writes: a person's Apply waits on the locked record and refuses a value changed meanwhile, and a
// step's lease follows the database clock, not the app's. Made-up data only.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeResponseFixture(label);
  workspaces.push(fx.workspaceId);
  return fx;
}

// Holds the row in an open transaction, starts the apply, then saves a value and commits: the apply must have been waiting.
async function applyBehindALock(lock: (tx: Parameters<Parameters<typeof db.$transaction>[0]>[0]) => Promise<unknown>, apply: () => Promise<unknown>) {
  let applying: Promise<unknown> = Promise.resolve();
  let settledEarly = false;
  await db.$transaction(async (tx) => {
    await lock(tx);
    applying = apply().then(
      () => null,
      (err: unknown) => err,
    );
    void applying.then(() => (settledEarly = true));
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(settledEarly).toBe(false);
  });
  return applying;
}

async function fieldsOf(proposalId: string) {
  return db.proposalField.findMany({ where: { proposalId } });
}

describe("a person's Apply and a value saved at the same moment", () => {
  it("waits for the contact and refuses the field that changed", async () => {
    const fx = await setup("lock-contact");
    const person = await addMember(fx.workspaceId, [["contacts", "UPDATE"], ["contacts", "READ"], ["intake", "APPROVE"], ["intake", "READ"]]);
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Locked", nationality: null });
    const item = await makeFormProposal(fx.workspaceId, "zz-lock", { contactId: contact.id, rows: [{ fieldKey: "contact.nationality", label: "Nationality", currentValue: null, incomingValue: "Singaporean" }] });
    const fields = await fieldsOf(item.id);

    const refused = await applyBehindALock(
      async (tx) => tx.contact.update({ where: { id: contact.id }, data: { nationality: "Malaysian" } }),
      () => contactApplier.apply(person.ctx, item, fields),
    );

    expect(refused).toBeInstanceOf(Error);
    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBe("Malaysian");
  });

  it("waits for the company and refuses the field that changed", async () => {
    const fx = await setup("lock-company");
    const person = await addMember(fx.workspaceId, [["companies", "UPDATE"], ["companies", "READ"], ["intake", "APPROVE"], ["intake", "READ"]]);
    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Locked Co");
    const item = await makeFormProposal(fx.workspaceId, "zz-lock-co", { companyId: company.id, rows: [{ fieldKey: "company.primarySsicCode", label: "SSIC code", currentValue: null, incomingValue: "62011" }] });
    const fields = await fieldsOf(item.id);

    const refused = await applyBehindALock(
      async (tx) => tx.company.update({ where: { id: company.id }, data: { primarySsicCode: "70201" } }),
      () => companyProfileApplier.apply(person.ctx, item, fields),
    );

    expect(refused).toBeInstanceOf(Error);
    expect((await db.company.findFirstOrThrow({ where: { id: company.id } })).primarySsicCode).toBe("70201");
  });
});

describe("a step's lease", () => {
  it("is set and renewed by the database clock, whatever the app's clock says", async () => {
    const fx = await setup("lease-clock");
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: "zz-lease", actionType: "START_TASK", config: {},
    });
    await db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "PENDING", claimToken: null, leaseExpiresAt: null, availableAt: new Date(Date.now() - 1000) } });
    const system = makeSystemCtx(fx.workspaceId, "Automations", []);
    const realNow = Date.now();
    const drift = 24 * 60 * 60 * 1000;
    const nearDatabaseClock = (lease: Date | null) => {
      expect(lease!.getTime() - realNow).toBeGreaterThan(AUTOMATION_LEASE_MS - 60_000);
      expect(lease!.getTime() - realNow).toBeLessThan(AUTOMATION_LEASE_MS + 60_000);
    };

    vi.useFakeTimers({ toFake: ["Date"], now: realNow + drift });
    try {
      const [claimed] = await claimStepRuns(system, new Date());
      nearDatabaseClock(claimed!.leaseExpiresAt);
      await getScopedDb(system).$transaction((tx) => holdStepClaim(tx, { stepRunId: claimed!.id, claimToken: claimed!.claimToken! }));
      nearDatabaseClock((await db.automationStepRun.findFirstOrThrow({ where: { id: claimed!.id } })).leaseExpiresAt);
    } finally {
      vi.useRealTimers();
    }
  });
});
