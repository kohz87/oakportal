import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { ensureDraft } from "@/app/(staff)/documents/esigning/new/actions/ensure-draft";
import { discardFreshDraft } from "@/app/(staff)/documents/esigning/new/actions/discard-fresh-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { discardEnvelopeDraft } from "@/server/esigning/discard-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

describe("discarding a never-sent draft", () => {
  it("removes the draft from the list and writes an audit row", async () => {
    const staff = await makeVaultUser("esign-discard", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Draft to throw away" });
      await discardEnvelopeDraft(staff.ctx, { envelopeId });
      const row = await db.esigningEnvelope.findFirst({ where: { id: envelopeId } });
      expect(row?.deletedAt).not.toBeNull();
      const listed = await listEnvelopes(staff.ctx, {});
      expect(JSON.stringify(listed)).not.toContain(envelopeId);
      const audit = await db.auditLog.findMany({ where: { resourceId: envelopeId }, select: { action: true } });
      expect(audit.map((entry) => entry.action)).toContain("ESIGNING_DRAFT_DISCARDED");
      await expect(discardEnvelopeDraft(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(NotFoundError);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("refuses an envelope that is no longer a draft or was ever sent", async () => {
    const staff = await makeVaultUser("esign-discard-sent", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Was sent" });
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
      await expect(discardEnvelopeDraft(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(ConflictError);
      await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "DRAFT" } });
      await db.esigningEnvelopeEvent.create({
        data: { workspaceId: staff.workspaceId, envelopeId, action: "SENT" },
      });
      await expect(discardEnvelopeDraft(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(ConflictError);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("refuses to send an envelope with no documents and no signers", async () => {
    const staff = await makeVaultUser("esign-send-empty", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Empty" });
      const error = await sendEnvelope(staff.ctx, { envelopeId }).catch((err: unknown) => err);
      expect(error).toBeInstanceOf(ValidationError);
      const fieldErrors = (error as ValidationError).fieldErrors;
      expect(Object.keys(fieldErrors)).toEqual(expect.arrayContaining(["NO_DOCUMENTS", "NO_SIGNERS"]));
      const row = await db.esigningEnvelope.findFirst({ where: { id: envelopeId } });
      expect(row?.status).toBe("DRAFT");
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("refuses to send a draft that was discarded", async () => {
    const staff = await makeVaultUser("esign-send-discarded", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Gone" });
      await discardEnvelopeDraft(staff.ctx, { envelopeId });
      await expect(sendEnvelope(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(NotFoundError);
      expect((await db.esigningEnvelope.findFirst({ where: { id: envelopeId } }))?.status).toBe("DRAFT");
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("is refused without update permission", async () => {
    const staff = await makeVaultUser("esign-discard-noupdate", GRANTS);
    const limited = await makeVaultUser("esign-discard-limited", [["esigning", "CREATE"], ["esigning", "READ"]]);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Mine" });
      await expect(discardEnvelopeDraft({ ...limited.ctx, workspaceId: staff.workspaceId }, { envelopeId })).rejects.toBeInstanceOf(PermissionError);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
      await deleteTestWorkspace(db, limited.workspaceId);
    }
  });

  it("does not find another workspace's envelope", async () => {
    const mine = await makeVaultUser("esign-discard-mine", GRANTS);
    const theirs = await makeVaultUser("esign-discard-theirs", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(theirs.ctx, { title: "Theirs" });
      await expect(discardEnvelopeDraft(mine.ctx, { envelopeId })).rejects.toBeInstanceOf(NotFoundError);
      expect((await db.esigningEnvelope.findFirst({ where: { id: envelopeId } }))?.deletedAt).toBeNull();
    } finally {
      await deleteTestWorkspace(db, mine.workspaceId);
      await deleteTestWorkspace(db, theirs.workspaceId);
    }
  });
});

describe("a refused first document", () => {
  it("leaves no draft behind", async () => {
    const staff = await makeVaultUser("esign-refused-first", [...GRANTS, ["generation", "READ"]]);
    try {
      const generated = await db.generatedDocument.create({
        data: { workspaceId: staff.workspaceId, title: "Unfinished resolution", content: "", status: "DRAFT", createdById: staff.userId },
      });
      const envelopeId = await ensureDraft(staff.ctx, { envelopeId: null, companyId: null, title: "Unfinished resolution" });
      await expect(
        addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: generated.id } }),
      ).rejects.toBeInstanceOf(ConflictError);
      expect(await discardFreshDraft(staff.ctx, envelopeId, true)).toBeNull();
      expect((await db.esigningEnvelope.findFirst({ where: { id: envelopeId } }))?.deletedAt).not.toBeNull();
      expect(JSON.stringify(await listEnvelopes(staff.ctx, {}))).not.toContain(envelopeId);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("is not started at all without update permission", async () => {
    const limited = await makeVaultUser("esign-create-only", [["esigning", "CREATE"], ["esigning", "READ"]]);
    try {
      await expect(ensureDraft(limited.ctx, { envelopeId: null, companyId: null, title: "Nope" })).rejects.toBeInstanceOf(PermissionError);
      expect(await db.esigningEnvelope.count({ where: { workspaceId: limited.workspaceId } })).toBe(0);
    } finally {
      await deleteTestWorkspace(db, limited.workspaceId);
    }
  });
});
