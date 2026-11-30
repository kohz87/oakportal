import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import type { ActToolName } from "@/lib/mcp/act-tool-names";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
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
];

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

describe("remindDraft with a system ctx", () => {
  it("still refuses it", async () => {
    const system: Ctx = { userId: null, workspaceId, roleId: person.roleId, actor: "system", channel: "system", actorName: "System" };
    const err = await outcome(() => remindDraft(system, { formId: "no-such-form", draftId: "no-such-draft" }));
    // A system ctx has no grants of its own, so it may stop at the permission check; either way it never reaches the form.
    expect(err).toBeInstanceOf(PermissionError);
  });
});
