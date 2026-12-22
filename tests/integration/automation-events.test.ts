import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { finishEnvelopeCompletion } from "@/server/esigning/public/finish-envelope-completion";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { lockFinalisedDocument } from "@/server/generation/lock-finalised-document";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { addMember } from "./helpers/add-member";
import { completeEnvelope } from "./helpers/complete-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";

// The four trigger call sites: one event per occurrence, written in the trigger's own transaction, and none unless an automation is on.
const spies = vi.hoisted(() => ({ emitted: [] as string[], failSubmitAudit: false }));
vi.mock("@/server/automations/events/emit-automation-event", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/automations/events/emit-automation-event")>();
  return {
    emitAutomationEvent: async (...args: Parameters<typeof real.emitAutomationEvent>) => {
      const written = await real.emitAutomationEvent(...args);
      spies.emitted.push(written);
      return written;
    },
  };
});
vi.mock("@/lib/audit/write-audit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/audit/write-audit")>();
  return {
    writeAudit: async (...args: Parameters<typeof real.writeAudit>) => {
      // Fails the submission after its event row is written, so the rollback is what gets tested.
      if (spies.failSubmitAudit && args[2].action === "FORM_SUBMITTED") throw new Error("ZZ UX TEST forced failure");
      return real.writeAudit(...args);
    },
  };
});

const workspaces: string[] = [];
let storageDir: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-automation-events-"));
  process.env.STORAGE_PATH = storageDir;
});

afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
}, 120_000);

async function fixture(label: string) {
  const staff = await makeVaultUser(label, [...SIGNING_GRANTS, ["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["companies", "CREATE"]]);
  workspaces.push(staff.workspaceId);
  const form = await createForm(staff.ctx, { title: "ZZ UX TEST onboarding" });
  const field = await addFormField(staff.ctx, { formId: form.id, type: "SHORT_TEXT", label: "Your name" });
  await publishForm(staff.ctx, form.id);
  const respondent: Ctx = { userId: null, workspaceId: staff.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: form.id };
  const submit = (submitToken?: string) => submitFormAnswers(respondent, { formId: form.id, answers: { [field.key]: "ZZ UX TEST" }, submitToken });
  const listen = (trigger: Parameters<typeof makeAutomation>[0]["trigger"], status?: "DRAFT" | "PAUSED") =>
    makeAutomation({ workspaceId: staff.workspaceId, ownerId: staff.userId, trigger, formId: trigger === "FORM_SUBMITTED" ? form.id : undefined, status });
  return { staff, submit, listen };
}

const eventsOf = (workspaceId: string) => db.automationEvent.findMany({ where: { workspaceId }, orderBy: { eventKey: "asc" } });

async function finalise(staff: Awaited<ReturnType<typeof makeVaultUser>>) {
  const draft = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title: "ZZ UX TEST resolution", pdf: await makePdfBytes(["Made up"]) });
  await lockFinalisedDocument(staff.ctx, { documentId: draft.id, revision: draft.revision, userId: staff.userId, now: new Date(), title: draft.title, metadata: {}, vaultDocumentId: "ZZ_vault", pdf: new Uint8Array() });
  return draft;
}

describe("automation events from the trigger call sites", () => {
  it("writes no event from any trigger when no automation is enabled", async () => {
    const { staff, submit, listen } = await fixture("au-off");
    for (const trigger of ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"] as const) {
      await listen(trigger, "DRAFT");
      await listen(trigger, "PAUSED");
    }
    spies.emitted.length = 0;
    await submit();
    await completeEnvelope(staff, { withCompany: true });
    await finalise(staff);
    await createCompany(staff.ctx, { uen: "202012345M", name: "ZZ UX TEST Quiet Pte. Ltd." });
    // All four call sites ran, and none wrote a row.
    expect(spies.emitted).toEqual(["none", "none", "none", "none"]);
    expect(await eventsOf(staff.workspaceId)).toEqual([]);
  }, 120_000);

  it("leaves no event when the submission transaction fails after the event was written", async () => {
    const { staff, submit, listen } = await fixture("au-rollback");
    await listen("FORM_SUBMITTED");
    spies.emitted.length = 0;
    spies.failSubmitAudit = true;
    try {
      await expect(submit()).rejects.toThrow("forced failure");
    } finally {
      spies.failSubmitAudit = false;
    }
    expect(spies.emitted).toEqual(["written"]);
    expect(await eventsOf(staff.workspaceId)).toEqual([]);
    expect(await db.formSubmission.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
  });

  it("leaves one event for a double-tap submit, and the public submit writes only the event", async () => {
    const { staff, submit, listen } = await fixture("au-double");
    await listen("FORM_SUBMITTED");
    const [first, second] = await Promise.all([submit("ZZ_double_tap_token_0001"), submit("ZZ_double_tap_token_0001")]);
    expect(second.submissionId).toBe(first.submissionId);
    const events = await eventsOf(staff.workspaceId);
    expect(events.map((event) => [event.trigger, event.eventKey, event.status])).toEqual([["FORM_SUBMITTED", "form:" + first.submissionId, "PENDING"]]);
    expect(await db.automationRun.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
    expect(await db.automationStepRun.count({ where: { workspaceId: staff.workspaceId } })).toBe(0);
  });

  it("leaves one event when an envelope completion runs twice", async () => {
    const { staff, listen } = await fixture("au-envelope");
    await listen("ENVELOPE_COMPLETED");
    spies.emitted.length = 0;
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true });
    // What a retry after a failed run does: the run is claimed and made again, with the next artifact version.
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { pdfGenerationStatus: "FAILED" } });
    expect(await finishEnvelopeCompletion(staff.ctx, envelopeId)).toBe("done");
    expect(spies.emitted).toEqual(["written", "duplicate"]);
    expect((await eventsOf(staff.workspaceId)).map((event) => event.eventKey)).toEqual(["envelope:" + envelopeId]);
    // The runner reads the envelope's facts.
    await runWorkspaceAutomations(makeSystemCtx(staff.workspaceId, "Automations", []), new Date(Date.now() + 1000));
    const run = await db.automationRun.findFirstOrThrow({ where: { workspaceId: staff.workspaceId } });
    expect(run.facts).toMatchObject({ "envelope.id": envelopeId, "envelope.companyId": staff.company.id });
  }, 120_000);

  it("writes one event each for a finalised document and a created company", async () => {
    const { staff, listen } = await fixture("au-other");
    await listen("DOCUMENT_FINALISED");
    await listen("COMPANY_CREATED");
    const draft = await finalise(staff);
    const company = await createCompany(staff.ctx, { uen: "202054321N", name: "ZZ UX TEST Listening Pte. Ltd." });
    expect((await eventsOf(staff.workspaceId)).map((event) => event.eventKey)).toEqual(["company:" + company.id, "doc:" + draft.id + ":r" + draft.revision]);
  }, 120_000);

  it("writes a new event and run when a reopened document is finalised again, and none twice for one revision", async () => {
    const { staff, listen } = await fixture("au-again");
    await listen("DOCUMENT_FINALISED");
    const draft = await finalise(staff);
    const lock = (revision: number) =>
      lockFinalisedDocument(staff.ctx, { documentId: draft.id, revision, userId: staff.userId, now: new Date(), title: draft.title, metadata: {}, vaultDocumentId: "ZZ_vault", pdf: new Uint8Array() });
    const unlocker = await addMember(staff.workspaceId, [["generation", "UPDATE"], ["generation", "READ"]]);
    await unlockGeneratedDocument(unlocker.ctx, { documentId: draft.id, reason: "ZZ UX TEST reopen" });
    await lock(draft.revision + 1);
    // Back to a draft without a new revision, which no screen can do: the event key alone stops a second event.
    await db.generatedDocument.update({ where: { id: draft.id }, data: { status: "DRAFT" } });
    await lock(draft.revision + 1);

    const keys = ["doc:" + draft.id + ":r" + draft.revision, "doc:" + draft.id + ":r" + (draft.revision + 1)];
    expect((await eventsOf(staff.workspaceId)).map((event) => event.eventKey)).toEqual(keys);
    await runWorkspaceAutomations(makeSystemCtx(staff.workspaceId, "Automations", []), new Date(Date.now() + 1000));
    expect(await db.automationRun.count({ where: { workspaceId: staff.workspaceId } })).toBe(2);
  }, 120_000);
});
