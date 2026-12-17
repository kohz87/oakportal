import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { startEnvelopeFromGenerated } from "@/server/generation/start-envelope-from-generated";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["esigning", "READ"],
  ["esigning", "CREATE"],
  ["esigning", "UPDATE"],
];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Reviewer" });
  await makeMembership(user.id, ws.id, role.id);
  const companyA = await db.company.create({ data: { workspaceId: ws.id, uen: "202600002K", name: "ZZ UX TEST Alpha Pte Ltd" } });
  const companyB = await db.company.create({ data: { workspaceId: ws.id, uen: "202600003K", name: "ZZ UX TEST Beta Pte Ltd" } });
  return { ws, user, companyA, companyB, ctx: personCtx(user.id, ws.id, role.id) };
}

async function finalised(t: Awaited<ReturnType<typeof tenant>>, title: string, companyId: string | null, withPdf = true, status: "FINALIZED" | "DRAFT" = "FINALIZED") {
  const pdfFileId = withPdf ? (await storeFile(t.ctx, { name: title + ".pdf", mimeType: "application/pdf", bytes: await makePdfBytes([title]) })).id : null;
  return db.generatedDocument.create({
    // A document with no saved PDF and no text cannot be printed, so it has no readable PDF to send.
    data: { workspaceId: t.ws.id, title, content: withPdf ? "<p>ZZ UX TEST text</p>" : "", status, companyId, pdfFileId, createdById: t.user.id },
  });
}

describe("send generated documents for e-signing", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("starts one draft envelope with both documents of one company, in the order given", async () => {
    const t = await tenant("gen-send-ok");
    const first = await finalised(t, "ZZ UX TEST First", t.companyA.id);
    const second = await finalised(t, "ZZ UX TEST Second", t.companyA.id);
    const { envelopeId } = await startEnvelopeFromGenerated(t.ctx, [second.id, first.id]);
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } });
    expect(envelope.status).toBe("DRAFT");
    const docs = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
    expect(docs.map((row) => row.generatedDocumentId)).toEqual([second.id, first.id]);
  });

  it("refuses two companies and a draft, and creates no envelope", async () => {
    const t = await tenant("gen-send-refuse");
    const a = await finalised(t, "ZZ UX TEST A", t.companyA.id);
    const b = await finalised(t, "ZZ UX TEST B", t.companyB.id);
    const d = await finalised(t, "ZZ UX TEST D", t.companyA.id, true, "DRAFT");
    await expect(startEnvelopeFromGenerated(t.ctx, [a.id, b.id, d.id])).rejects.toBeInstanceOf(ConflictError);
    expect(await db.esigningEnvelope.count({ where: { workspaceId: t.ws.id } })).toBe(0);
  });

  it("accepts more than a hundred ticked documents (the list shows up to 200)", async () => {
    const t = await tenant("gen-send-page");
    await db.generatedDocument.createMany({
      data: Array.from({ length: 101 }, (_, index) => ({ workspaceId: t.ws.id, title: "ZZ UX TEST " + index, content: "", status: "DRAFT" as const, createdById: t.user.id })),
    });
    const ids = (await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id }, select: { id: true } })).map((row) => row.id);
    // The size is accepted; what stops these is that they are drafts.
    await expect(startEnvelopeFromGenerated(t.ctx, ids)).rejects.toBeInstanceOf(ConflictError);
  });

  it("discards the draft when a document cannot be added", async () => {
    const t = await tenant("gen-send-discard");
    const good = await finalised(t, "ZZ UX TEST Good", t.companyA.id);
    const noPdf = await finalised(t, "ZZ UX TEST No PDF", t.companyA.id, false);
    await expect(startEnvelopeFromGenerated(t.ctx, [good.id, noPdf.id])).rejects.toThrow();
    const envelopes = await db.esigningEnvelope.findMany({ where: { workspaceId: t.ws.id } });
    expect(envelopes).toHaveLength(1);
    expect(envelopes[0].deletedAt).not.toBeNull();
  });
});
