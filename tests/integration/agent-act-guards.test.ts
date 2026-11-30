import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import type { ActToolName } from "@/lib/mcp/act-tool-names";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { validateBatchItem } from "@/server/generation/validate-batch-item";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { remindSigners } from "@/server/esigning/remind-signers";
import { remindDraft } from "@/server/forms/remind-draft";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { sendManualRequestReminder } from "@/server/requests/send-manual-request-reminder";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

// Each guarded service, the act tool that may pass it, and the sentence it refused agents with before this change.
// Inputs are made up and name rows that do not exist: a call that gets past the guard fails later (not found or invalid).
const CASES: { name: string; tool: ActToolName; message: string; call: (ctx: Ctx) => Promise<unknown> }[] = [
  {
    name: "markOccurrencesBilled",
    tool: "mark_occurrences_billed",
    message: "Agents cannot change billing. A person has to do this.",
    call: (ctx) => markOccurrencesBilled(ctx, { ids: ["no-such-occurrence"], billedDate: "2026-11-30" }),
  },
  {
    name: "createDocumentRequest",
    tool: "send_document_request",
    message: "Agents cannot change vault documents directly.",
    call: (ctx) => createDocumentRequest(ctx, { companyId: "no-such-company" }),
  },
  {
    name: "sendDocumentRequest",
    tool: "send_document_request",
    message: "Agents cannot change vault documents directly.",
    call: (ctx) => sendDocumentRequest(ctx, "no-such-request"),
  },
  {
    name: "sendManualRequestReminder",
    tool: "send_request_reminder",
    message: "Agents cannot send reminders directly. A person has to do this.",
    call: (ctx) => sendManualRequestReminder(ctx, "no-such-request"),
  },
  {
    name: "remindSigners",
    tool: "remind_signers",
    message: "Agents cannot send signing reminders. A person has to do this.",
    call: (ctx) => remindSigners(ctx, { envelopeId: "no-such-envelope" }),
  },
  {
    name: "remindDraft",
    tool: "remind_form_draft",
    message: "Only a signed-in person can email a form reminder.",
    call: (ctx) => remindDraft(ctx, { formId: "no-such-form", draftId: "no-such-draft" }),
  },
  {
    name: "startGenerationBatch",
    tool: "generate_document",
    message: "Agents cannot change vault documents directly.",
    call: (ctx) => startGenerationBatch(ctx, { templateIds: ["no-such-template"], companyIds: ["no-such-company"], masterValues: {} }),
  },
  {
    name: "validateBatchItem",
    tool: "generate_document",
    message: "Agents cannot change vault documents directly.",
    call: (ctx) => validateBatchItem(ctx, { batchId: "no-such-batch", itemId: "no-such-item" }),
  },
  {
    name: "renderBatchItem",
    tool: "generate_document",
    message: "Agents cannot change vault documents directly.",
    call: (ctx) => renderBatchItem(ctx, { batchId: "no-such-batch", itemId: "no-such-item" }),
  },
  {
    name: "createEnvelopeDraft",
    tool: "prepare_envelope",
    message: "Agents cannot create envelopes. A person has to do this.",
    call: (ctx) => createEnvelopeDraft(ctx, { title: "Made-up engagement letter" }),
  },
  {
    name: "setEnvelopeDelivery",
    tool: "prepare_envelope",
    message: "Agents cannot change envelopes. A person has to do this.",
    call: (ctx) => setEnvelopeDelivery(ctx, ENVELOPE_DELIVERY),
  },
  {
    name: "addEnvelopeDocument",
    tool: "prepare_envelope",
    message: "Agents cannot change envelopes. A person has to do this.",
    call: (ctx) => addEnvelopeDocument(ctx, { envelopeId: "no-such-envelope", source: { kind: "VAULT", vaultDocumentId: "no-such-document" } }),
  },
  {
    name: "setEnvelopeRecipients",
    tool: "prepare_envelope",
    message: "Agents cannot change envelopes. A person has to do this.",
    call: (ctx) =>
      setEnvelopeRecipients(ctx, {
        envelopeId: "no-such-envelope",
        signingOrder: "PARALLEL",
        recipients: [{ type: "SIGNER", name: "Wei Jie Lim", email: "weijie@example.test", order: 1, documentIds: [] }],
      }),
  },
  {
    name: "autoPlaceSignatureFields",
    tool: "prepare_envelope",
    message: "Agents cannot change envelopes. A person has to do this.",
    call: (ctx) => autoPlaceSignatureFields(ctx, { envelopeId: "no-such-envelope" }),
  },
];

const ENVELOPE_DELIVERY = {
  envelopeId: "no-such-envelope",
  deliveryMethod: "EMAIL",
  expiresAt: null,
  remindersEnabled: false,
  reminderEveryDays: null,
  reminderMaxCount: null,
  notifySignersOnCompletion: true,
  copyCcOnCompletion: true,
  attachCertificate: true,
  saveToSharePoint: false,
};

let db: PrismaClient;
let workspaceId = "";
let person: Ctx;
const OTHER_TOOL: Record<ActToolName, ActToolName> = {
  mark_occurrences_billed: "send_client_email",
  send_document_request: "remind_signers",
  remind_signers: "remind_form_draft",
  remind_form_draft: "send_document_request",
  send_client_email: "remind_signers",
  send_request_reminder: "remind_signers",
  generate_document: "prepare_envelope",
  prepare_envelope: "generate_document",
};

// The error a call ends with, or null when it succeeded.
async function outcome(call: () => Promise<unknown>): Promise<Error | null> {
  try {
    await call();
    return null;
  } catch (err) {
    return err as Error;
  }
}

beforeAll(async () => {
  db = await loadTestDb();
  ({ workspaceId } = await createTestWorkspace(db, "agent-act-guards"));
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(workspaceId, [
    ["billing", "UPDATE"], ["vault", "CREATE"], ["vault", "UPDATE"], ["esigning", "UPDATE"], ["forms", "UPDATE"], ["forms", "READ"],
    ["generation", "CREATE"], ["generation", "UPDATE"], ["generation", "READ"], ["templates", "READ"], ["companies", "READ"],
    ["esigning", "CREATE"], ["esigning", "READ"],
  ]);
  await makeMembership(user.id, workspaceId, role.id);
  person = personCtx(user.id, workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

describe.each(CASES)("$name", ({ tool, message, call }) => {
  const agent = (extra: Partial<Ctx> = {}): Ctx => ({ ...person, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)", ...extra });

  it("still refuses an agent with no agentAct, with the old message", async () => {
    const err = await outcome(() => call(agent()));
    expect(err).toBeInstanceOf(PermissionError);
    expect(err?.message).toBe(message);
  });

  it("refuses an agent whose agentAct names a different act tool", async () => {
    const err = await outcome(() => call(agent({ agentAct: OTHER_TOOL[tool] })));
    expect(err).toBeInstanceOf(PermissionError);
    expect(err?.message).toBe(message);
  });

  it("lets the right agentAct past the guard (it fails later on the made-up ids)", async () => {
    const err = await outcome(() => call(agent({ agentAct: tool })));
    expect(err?.message).not.toBe(message);
  });

  it("leaves a person unchanged", async () => {
    const err = await outcome(() => call(person));
    expect(err?.message).not.toBe(message);
  });
});

// One act tool's ctx never opens another tool's guard, even a neighbouring one in the same area.
describe("the new act ctxs against guards that must stay person-only", () => {
  const agentFor = (tool: ActToolName): Ctx => ({ ...person, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)", agentAct: tool });
  const envelopeId = "no-such-envelope";

  const GUARDED: [string, string, (ctx: Ctx) => Promise<unknown>][] = [
    ["sendEnvelope", "Agents cannot send envelopes. A person has to do this.", (ctx) => sendEnvelope(ctx, { envelopeId })],
    ["setEnvelopeFields", "Agents cannot change envelopes. A person has to do this.", (ctx) => setEnvelopeFields(ctx, { envelopeId, fields: [] })],
    ["voidEnvelope", "Agents cannot void envelopes. A person has to do this.", (ctx) => voidEnvelope(ctx, { envelopeId })],
    ["finaliseGeneratedDocument", "Agents cannot change vault documents directly.", (ctx) => finaliseGeneratedDocument(ctx, { documentId: "no-such-document" })],
    ["updateDocumentContent", "Agents cannot change vault documents directly.", (ctx) => updateDocumentContent(ctx, { documentId: "no-such-document", html: "<p>Made up</p>", revision: 0 })],
    ["createEnvelopeDraft", "Agents cannot create envelopes. A person has to do this.", (ctx) => createEnvelopeDraft(ctx, { title: "Made-up letter" })],
  ];

  // Every guard is tried with both new act ctxs. createEnvelopeDraft is skipped for prepare_envelope, which passes it by design.
  it.each(
    (["prepare_envelope", "generate_document"] as const).flatMap((tool) =>
      GUARDED.filter(([name]) => !(tool === "prepare_envelope" && name === "createEnvelopeDraft")).map(([name, message, call]) => [tool, name, message, call] as const),
    ),
  )("refuses for %s: %s", async (tool, _name, message, call) => {
    const err = await outcome(() => call(agentFor(tool)));
    expect(err).toBeInstanceOf(PermissionError);
    expect(err?.message).toBe(message);
  });
});

describe("remindDraft with a system ctx", () => {
  it("still refuses it", async () => {
    const system: Ctx = { userId: null, workspaceId, roleId: person.roleId, actor: "system", channel: "system", actorName: "System" };
    const err = await outcome(() => remindDraft(system, { formId: "no-such-form", draftId: "no-such-draft" }));
    // A system ctx has no grants of its own, so it may stop at the permission check; either way it never reaches the form.
    expect(err).toBeInstanceOf(PermissionError);
  });
});
