import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { runUpdateRecordsStep } from "@/server/automations/actions/records/run-update-records-step";
import { loadLiveFieldValues } from "@/server/intake/appliers/load-live-field-values";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { makeRecordContact } from "./helpers/make-record-contact";
import { recordsStepFixture } from "./helpers/records-step-fixture";

// A decision made between the automation's read of the record and its write (C review 1, finding 4). All data is made up.
vi.mock("@/server/intake/appliers/load-live-field-values", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/intake/appliers/load-live-field-values")>();
  return { loadLiveFieldValues: vi.fn(real.loadLiveFieldValues) };
});

const { setup, stepFor, clearWorkspaces } = recordsStepFixture();
afterAll(clearWorkspaces);

describe("a field rejected after the record was read", () => {
  it("is not written", async () => {
    const fx = await setup("decided-read");
    const email = "zz.decided.read@example.invalid";
    const contact = await makeRecordContact(fx.workspaceId, { name: "ZZ UX TEST Decided Read", email, nationality: null });
    const response = await fx.addResponse({ respondentEmail: email, answers: {} });
    const proposal = await makeFormProposal(fx.workspaceId, response.id, {
      rows: [{ fieldKey: "contact.nationality", label: "Contact nationality", currentValue: null, incomingValue: "Singaporean" }],
    });
    const made = await stepFor(fx, response.id, { autoApply: "fill_blank" });
    const real = (await vi.importActual<typeof import("@/server/intake/appliers/load-live-field-values")>("@/server/intake/appliers/load-live-field-values")).loadLiveFieldValues;
    // The first read is the one before the write: a person rejects the field just after it.
    vi.mocked(loadLiveFieldValues).mockImplementationOnce(async (...args) => {
      const values = await real(...args);
      await db.proposalField.updateMany({ where: { proposalId: proposal.id }, data: { decision: "REJECTED" } });
      return values;
    });

    await runUpdateRecordsStep(made.adapterInput);

    expect((await db.contact.findFirstOrThrow({ where: { id: contact.id } })).nationality).toBeNull();
    expect((await db.proposalField.findFirstOrThrow({ where: { proposalId: proposal.id } })).decision).toBe("REJECTED");
  });
});
