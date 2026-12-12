import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let envelopeId: string;

beforeAll(async () => {
  staff = await makeVaultUser("esign-match-line", [["esigning", "CREATE"], ["esigning", "READ"], ["companies", "READ"]]);
  const { workspaceId, userId, ctx } = staff;
  const created = await createEnvelopeDraft(ctx, { title: "Lantern board pack" });
  envelopeId = created.envelopeId;
  const source = await db.generatedDocument.create({
    data: { workspaceId, title: "Source", content: "<p>x</p>", createdById: userId },
  });
  await db.esigningEnvelopeDocument.create({
    data: {
      workspaceId,
      envelopeId,
      sourceKind: "GENERATED",
      generatedDocumentId: source.id,
      fileName: "orchidlease NRIC_S1234567D.pdf",
      originalHash: "0".repeat(64),
      pageCount: 1,
      sortOrder: 0,
      fileSize: 10,
    },
  });
  await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId, type: "SIGNER", name: "Priya Nair", colorTag: "blue" } });
  await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId, type: "CC", name: "Harbour Clerk", colorTag: "blue" } });
  await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId, type: "SIGNER", name: "Removed Rowan", colorTag: "blue", removedAt: new Date() } });
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("e-signing search says what it matched", () => {
  it("masks the ID number in a matched file name and keeps the raw number out of the result", async () => {
    const result = await listEnvelopes(staff.ctx, { q: "orchidlease" }, { matchLines: true });
    expect(result.total).toBe(1);
    expect(result.rows[0]!.matched).toBe("Matched document: orchidlease NRIC_S••••567D.pdf");
    const json = JSON.stringify(result);
    expect(json.includes("S1234567D")).toBe(false);
  });

  it("names a matched signer and a matched CC recipient", async () => {
    const signer = await listEnvelopes(staff.ctx, { q: "priya" }, { matchLines: true });
    expect(signer.rows[0]!.matched).toBe("Matched recipient: Priya Nair");
    const cc = await listEnvelopes(staff.ctx, { q: "harbour" }, { matchLines: true });
    expect(cc.rows[0]!.matched).toBe("Matched recipient: Harbour Clerk");
  });

  it("does not find a removed recipient", async () => {
    const result = await listEnvelopes(staff.ctx, { q: "rowan" }, { matchLines: true });
    expect(result.total).toBe(0);
    expect(result.counts.all).toBe(0);
  });

  it("gives no matched line when the title holds the search", async () => {
    const result = await listEnvelopes(staff.ctx, { q: "lantern" }, { matchLines: true });
    expect(result.total).toBe(1);
    expect(result.rows[0]!.matched).toBeNull();
  });

  it("names both the document and the recipient when both match", async () => {
    const { workspaceId, userId, ctx } = staff;
    const source = await db.generatedDocument.create({
      data: { workspaceId, title: "Source two", content: "<p>x</p>", createdById: userId },
    });
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId,
        envelopeId,
        sourceKind: "GENERATED",
        generatedDocumentId: source.id,
        fileName: "zeta schedule.pdf",
        originalHash: "1".repeat(64),
        pageCount: 1,
        sortOrder: 1,
        fileSize: 10,
      },
    });
    await db.esigningEnvelopeRecipient.create({ data: { workspaceId, envelopeId, type: "SIGNER", name: "Zeta Lim", colorTag: "blue" } });
    const result = await listEnvelopes(ctx, { q: "zeta" }, { matchLines: true });
    expect(result.rows[0]!.matched).toBe("Matched document: zeta schedule.pdf · Matched recipient: Zeta Lim");
  });

  it("does not search file names for an ID number", async () => {
    const result = await listEnvelopes(staff.ctx, { q: "S1234567D" }, { matchLines: true });
    expect(result.total).toBe(0);
  });

  it("gives no matched line unless the caller asks for them", async () => {
    const result = await listEnvelopes(staff.ctx, { q: "priya" });
    expect(result.rows[0]!.matched).toBeNull();
  });

  it("gives no matched line when nothing is searched", async () => {
    const result = await listEnvelopes(staff.ctx, {}, { matchLines: true });
    expect(result.rows.length).toBeGreaterThan(0);
    expect(result.rows.every((row) => row.matched === null)).toBe(true);
  });
});
