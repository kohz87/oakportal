import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelopeDocumentFile } from "@/server/esigning/get-envelope-document-file";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { runSharePointFilings } from "@/server/sharepoint/filing/run-sharepoint-filings";
import { linkCompanyFolder } from "@/server/sharepoint/link-company-folder";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { installFakeDrive } from "../helpers/fake-drive/install-fake-drive";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeSharePointConnector } from "./helpers/make-sharepoint-connector";
import { planClearing } from "./helpers/plan-clearing";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async () => ({ bytes: Buffer.from(await makePdfBytes(["ZZ UX TEST"])), anchors: [] }) }));

let t: Awaited<ReturnType<typeof makeClearFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  t = await makeClearFixture("after-clearing");
  for (const action of ["CREATE", "READ", "UPDATE", "APPROVE"] as const) await db.rolePermission.create({ data: { roleId: t.owner.roleId!, resource: "esigning", action } });
});
afterEach(() => {
  expectAllScripted();
  clearTokenCache();
});
afterAll(async () => {
  await deleteTestWorkspace(db, t.ws.id);
});

it("an envelope that is out, a copy of it, an older version and a waiting SharePoint filing all go on after a clearing and a purge", async () => {
  await makeSharePointConnector(t.ws.id);
  const { drive } = installFakeDrive();
  const company = t.companies[0]!;
  const folder = drive.addFolder(drive.addFolder(drive.rootId, "Clients").id, "ZZ UX TEST Kopi Lane");
  await linkCompanyFolder(t.owner, { companyId: company.id, folderItemId: folder.id });

  const { documentId } = await t.make(t.plain.id);
  await finaliseGeneratedDocument(t.owner, { documentId });
  const { envelopeId } = await createEnvelopeDraft(t.owner, { title: "ZZ UX TEST Envelope", companyId: company.id });
  const { envelopeDocumentId } = await addEnvelopeDocument(t.owner, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: documentId }, visibility: "EVERYONE" });
  await setEnvelopeRecipients(t.owner, { envelopeId, signingOrder: "SEQUENTIAL", recipients: [{ name: "ZZ Tan Siti", email: "zz.siti@kopi.example", type: "SIGNER", documentIds: [envelopeDocumentId] }] });
  await autoPlaceSignatureFields(t.owner, { envelopeId });
  await setEnvelopeDelivery(t.owner, { envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: false, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false });
  await sendEnvelope(t.owner, { envelopeId });
  const other = await t.make(t.plain.id);

  const look = async () => ({
    documents: await db.generatedDocument.findMany({ where: { workspaceId: t.ws.id }, orderBy: { id: "asc" } }),
    envelope: await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } }),
    file: createHash("sha256").update((await getEnvelopeDocumentFile(t.owner, { envelopeId, envelopeDocumentId })).bytes).digest("hex"),
    filings: await db.esigningSharePointFiling.findMany({ where: { workspaceId: t.ws.id } }),
  });
  const before = await look();
  expect(before.filings.map((one) => [one.status, one.templateId])).toEqual([["PENDING", t.plain.id]]);
  await clearTemplates(t.owner, { go: await planClearing(t.owner), word: "REMOVE" });
  await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
  expect(await look()).toEqual(before);
  // Documents and the filing point at the letter, so it and what it prints stay in the bin; the rest is gone for good.
  expect((await t.rows()).templates.filter((one) => one.deletedAt !== null).map((one) => one.id)).toEqual([t.plain.id]);
  expect((await t.rows()).sections.filter((one) => one.deletedAt !== null).map((one) => one.name).sort()).toEqual(["foot", "inner"]);

  expect(await runSharePointFilings(makeSystemCtx(t.ws.id, "ZZ UX TEST filing", []))).toEqual({ filed: 1, failed: 0 });
  expect((await db.esigningSharePointFiling.findFirstOrThrow({ where: { workspaceId: t.ws.id } })).status).toBe("COMPLETED");

  await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED", voidedAt: new Date() } });
  const copy = await copyEnvelopeAsDraft(t.owner, { envelopeId });
  expect((await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId: copy.envelopeId } })).generatedDocumentId).toBe(documentId);

  // The other one can be changed back, finalised, unlocked and finalised again.
  const words = (await db.generatedDocument.findUniqueOrThrow({ where: { id: other.documentId } })).content;
  await finaliseGeneratedDocument(t.owner, { documentId: other.documentId });
  await unlockGeneratedDocument(t.owner, { documentId: other.documentId, reason: "ZZ UX TEST" });
  const newest = async () => (await db.generatedDocumentVersion.findFirstOrThrow({ where: { documentId: other.documentId }, orderBy: { number: "desc" } })).number;
  const seenVersion = await newest();
  await restoreDocumentVersion(t.owner, { documentId: other.documentId, number: 1, seenVersion });
  expect(await newest()).toBe(seenVersion + 1);
  expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: other.documentId } })).content).toBe(words);
  await readGeneratedPdf(t.owner, { documentId: other.documentId });
  await finaliseGeneratedDocument(t.owner, { documentId: other.documentId });
}, 60_000);
