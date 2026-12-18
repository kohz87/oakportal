import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { planCompletionCopies } from "@/server/esigning/public/plan-completion-copies";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { setEsigningCcEmail } from "@/server/workspace-settings/set-esigning-cc-email";
import { updateEsigningCcEmails } from "@/server/workspace-settings/update-esigning-cc-emails";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["workspace", "UPDATE"],
];
const ALWAYS = ["records@example.com", "finance@example.com"];

// Made-up names and addresses only. No test here calls the network.
describe("always send a copy to", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;

  beforeAll(async () => {
    staff = await makeVaultUser("esign-always-cc", GRANTS);
  });

  afterAll(async () => {
    await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("saves the list and writes one audit entry", async () => {
    expect(await updateEsigningCcEmails(staff.ctx, { emails: ALWAYS })).toEqual(ALWAYS);
    const row = await db.workspace.findUniqueOrThrow({ where: { id: staff.workspaceId }, select: { esigningCcEmails: true } });
    expect(row.esigningCcEmails).toEqual(ALWAYS);
    const audits = await db.auditLog.count({
      where: { workspaceId: staff.workspaceId, action: "WORKSPACE_ESIGNING_CC_UPDATED" },
    });
    expect(audits).toBe(1);
  });

  it("refuses an eleventh address, a bad address and a case-only duplicate", async () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `person${i}@example.com`);
    await expect(updateEsigningCcEmails(staff.ctx, { emails: eleven })).rejects.toThrow();
    await expect(updateEsigningCcEmails(staff.ctx, { emails: ["not-an-address"] })).rejects.toThrow();
    await expect(updateEsigningCcEmails(staff.ctx, { emails: ["Records@example.com", "records@example.com"] })).rejects.toThrow();
    const row = await db.workspace.findUniqueOrThrow({ where: { id: staff.workspaceId }, select: { esigningCcEmails: true } });
    expect(row.esigningCcEmails).toEqual(ALWAYS);
  });

  it("needs workspace update", async () => {
    const reader = await makeVaultUser("esign-always-cc-noupdate", [["esigning", "UPDATE"]]);
    try {
      await expect(updateEsigningCcEmails(reader.ctx, { emails: ["x@example.com"] })).rejects.toThrow(PermissionError);
    } finally {
      await deleteTestWorkspace(db, reader.workspaceId);
    }
  });

  it("keeps both of two addresses marked at the same moment", async () => {
    await updateEsigningCcEmails(staff.ctx, { emails: ALWAYS });
    const marked = ["one@example.com", "two@example.com", "three@example.com", "four@example.com"];
    try {
      await Promise.all(marked.map((email) => setEsigningCcEmail(staff.ctx, { email, always: true })));
      const row = await db.workspace.findUniqueOrThrow({ where: { id: staff.workspaceId }, select: { esigningCcEmails: true } });
      expect([...row.esigningCcEmails].sort()).toEqual([...ALWAYS, ...marked].sort());
    } finally {
      await updateEsigningCcEmails(staff.ctx, { emails: ALWAYS });
    }
  });

  it("needs a signed-in person", async () => {
    await expect(
      updateEsigningCcEmails({ ...staff.ctx, actor: "agent", userId: null }, { emails: ["x@example.com"] }),
    ).rejects.toThrow(PermissionError);
  });

  it("starts a new draft with the list in CC, and an existing envelope does not change when the list does", async () => {
    const first = await createEnvelopeDraft(staff.ctx, { title: "ZZ Test first draft" });
    const ccRows = await db.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: first.envelopeId, type: "CC", removedAt: null },
      select: { email: true, role: true },
      orderBy: { email: "asc" },
    });
    expect(ccRows).toEqual(ALWAYS.map((email) => ({ email, role: "CC" })).sort((a, b) => a.email.localeCompare(b.email)));

    await updateEsigningCcEmails(staff.ctx, { emails: ["new-list@example.com"] });
    const after = await loadDraftCc(staff.ctx, first.envelopeId);
    expect(after.map((row) => row.email).sort()).toEqual([...ALWAYS].sort());
    await updateEsigningCcEmails(staff.ctx, { emails: ALWAYS });
  });

  it("gives a copy of a voided envelope its CC once", async () => {
    const source = await createEnvelopeDraft(staff.ctx, { title: "ZZ Test source" });
    await db.esigningEnvelope.update({ where: { id: source.envelopeId }, data: { status: "VOIDED" } });
    const copy = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: source.envelopeId });
    const rows = await db.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: copy.envelopeId, type: "CC", removedAt: null },
      select: { email: true },
    });
    expect(rows.map((row) => row.email).sort()).toEqual([...ALWAYS].sort());
  });

  it("keeps the CC rows when the signers are saved again, and a removal sticks", async () => {
    const draft = await createEnvelopeDraft(staff.ctx, { title: "ZZ Test resave" });
    const signer = { name: "Mei Ling Tan", email: "meiling.tan@example.com", type: "SIGNER", documentIds: [], requiresAccessCode: false };
    const cc = await loadDraftCc(staff.ctx, draft.envelopeId);
    await setEnvelopeRecipients(staff.ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "PARALLEL",
      recipients: [signer, ...cc.map((row) => ({ ...row, documentIds: [] }))],
    });
    const kept = await loadDraftCc(staff.ctx, draft.envelopeId);
    expect(kept).toHaveLength(ALWAYS.length);

    await setEnvelopeRecipients(staff.ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "PARALLEL",
      recipients: [signer],
    });
    expect(await loadDraftCc(staff.ctx, draft.envelopeId)).toEqual([]);
  });

  it("does not conflict when the wizard saves the same addresses as new recipients without ids", async () => {
    const draft = await createEnvelopeDraft(staff.ctx, { title: "ZZ Test wizard save" });
    await setEnvelopeRecipients(staff.ctx, {
      envelopeId: draft.envelopeId,
      signingOrder: "PARALLEL",
      recipients: ALWAYS.map((email) => ({ name: email, email, type: "CC", documentIds: [], requiresAccessCode: false })),
    });
    const rows = await db.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: draft.envelopeId, type: "CC", removedAt: null },
      select: { email: true },
    });
    expect(rows.map((row) => row.email).sort()).toEqual([...ALWAYS].sort());
  });

  it("a signer with the same address as a CC address gets one completion mail", () => {
    const plan = planCompletionCopies({
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      completionCopyEmails: [],
      recipients: [
        { id: "signer-1", name: "Mei Ling Tan", email: "records@example.com", type: "SIGNER", removedAt: null },
        { id: "cc-1", name: "records", email: "records@example.com", type: "CC", removedAt: null },
      ],
      sender: null,
      documents: [{ id: "doc-1", visibility: "EVERYONE" }],
      assignments: [{ recipientId: "signer-1", documentId: "doc-1" }],
    });
    expect(plan).toHaveLength(1);
  });
});
