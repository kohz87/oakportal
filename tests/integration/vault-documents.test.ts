import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { addVaultTag } from "@/server/vault/add-vault-tag";
import { decideVaultDuplicate } from "@/server/vault/decide-vault-duplicate";
import { deleteVaultDocument } from "@/server/vault/delete-vault-document";
import { getVaultDocument } from "@/server/vault/get-vault-document";
import { getVaultDocumentFile } from "@/server/vault/get-vault-document-file";
import { linkVaultDocument } from "@/server/vault/link-vault-document";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { removeVaultTag } from "@/server/vault/remove-vault-tag";
import { restoreVaultDocument } from "@/server/vault/restore-vault-document";
import { unlinkVaultDocument } from "@/server/vault/unlink-vault-document";
import { updateVaultDocument } from "@/server/vault/update-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-vault-"));
  process.env.STORAGE_PATH = storageDir;
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["vault", "UPDATE"],
  ["vault", "DELETE"],
];

async function upload(
  ctx: Parameters<typeof uploadVaultDocument>[0],
  name: string,
  bytes: Uint8Array,
  companyId?: string,
  category?: string,
) {
  return uploadVaultDocument(ctx, { file: { name, type: "", bytes }, companyId: companyId ?? null, category: category ?? null, source: "STAFF" });
}

// One workspace with a PDF tenancy agreement, a PNG receipt and a PDF invoice, all made-up sample content.
async function seed() {
  const user = await makeVaultUser("vault-ops", GRANTS);
  const agreement = await upload(
    user.ctx,
    "Tenancy agreement 2024.pdf",
    await makePdfBytes(["Tenancy agreement for Kopi Lane Holdings", "The term is two years from 1 March 2024"]),
    user.company.id,
    "CONTRACTS",
  );
  const receipt = await upload(user.ctx, "Receipt.png", makePngBytes(300, 200));
  const invoice = await upload(
    user.ctx,
    "Harbourline invoice HL-1042.pdf",
    await makePdfBytes(["Tax invoice from Harbourline Logistics"]),
  );
  return { user, agreement: agreement.documentId, receipt: receipt.documentId, invoice: invoice.documentId };
}

describe("listVaultDocuments", () => {
  it("finds documents by text inside their pages and by file name", async () => {
    const { user, agreement } = await seed();
    const byText = await listVaultDocuments(user.ctx, { withCounts: true, q: "two years" });
    expect(byText.rows.map((row) => row.id)).toEqual([agreement]);
    const byName = await listVaultDocuments(user.ctx, { withCounts: true, q: "receipt" });
    expect(byName.rows.map((row) => row.fileName)).toEqual(["Receipt.png"]);
  });

  it("masks an ID number in the original file name and finds a document by that name", async () => {
    const { user, receipt } = await seed();
    await db.document.update({ where: { id: receipt }, data: { originalFileName: "Passport scan S1234567A.png" } });
    const list = await listVaultDocuments(user.ctx, { withCounts: true, q: "passport scan" });
    expect(list.rows.map((row) => row.id)).toEqual([receipt]);
    expect(list.rows[0]!.originalFileName).toBe("Passport scan S••••567A.png");
    expect(JSON.stringify(list.rows)).not.toContain("1234567");
    const byNumber = await listVaultDocuments(user.ctx, { withCounts: true, q: "S1234567A" });
    expect(byNumber.rows).toEqual([]);
  });

  it("filters by company and category and counts the queue tiles over the whole vault", async () => {
    const { user, agreement, receipt, invoice } = await seed();
    const byCompany = await listVaultDocuments(user.ctx, { withCounts: true, companyId: (await getVaultDocument(user.ctx, agreement)).document.companyId });
    expect(byCompany.rows.map((row) => row.id)).toEqual([agreement]);
    expect(byCompany.rows[0].companyName).toBe("Kopi Lane Holdings Pte. Ltd.");
    const byCategory = await listVaultDocuments(user.ctx, { withCounts: true, category: "CONTRACTS" });
    expect(byCategory.rows.map((row) => row.id)).toEqual([agreement]);
    const all = await listVaultDocuments(user.ctx, { withCounts: true });
    expect(all.total).toBe(3);
    expect(all.counts.all).toBe(3);
    expect(all.counts.review).toBe(3);
    expect(all.rows.map((row) => row.id).sort()).toEqual([agreement, receipt, invoice].sort());
  });

  it("lists duplicates and failed files through the status filter", async () => {
    const { user, receipt } = await seed();
    await upload(user.ctx, "Receipt again.png", makePngBytes(300, 200));
    const dups = await listVaultDocuments(user.ctx, { withCounts: true, status: "duplicates" });
    expect(dups.rows).toHaveLength(1);
    expect(dups.rows[0].duplicateStatus).toBe("SUSPECTED");
    const failed = await listVaultDocuments(user.ctx, { withCounts: true, status: "failed" });
    expect(failed.rows).toHaveLength(0);
    expect(receipt).toBeTruthy();
  });

  it("does not show another workspace's documents", async () => {
    const { agreement } = await seed();
    const other = await makeVaultUser("vault-ops-other", GRANTS);
    const list = await listVaultDocuments(other.ctx, { withCounts: true });
    expect(list.rows.map((row) => row.id)).not.toContain(agreement);
    await expect(getVaultDocument(other.ctx, agreement)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("getVaultDocument and updateVaultDocument", () => {
  it("returns pages, tags, links, history and duplicates for one document", async () => {
    const { user, agreement } = await seed();
    const detail = await getVaultDocument(user.ctx, agreement);
    expect(detail.pages.map((page) => page.pageNumber)).toEqual([1, 2]);
    expect(detail.companyName).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(detail.history.map((event) => event.eventType)).toEqual(["UPLOADED"]);
    expect(detail.duplicates.status).toBe("NONE");
  });

  it("changes the name, category, company and contact links, and records history", async () => {
    const { user, receipt } = await seed();
    const contact = await db.contact.create({
      data: { workspaceId: user.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" },
    });
    await updateVaultDocument(user.ctx, {
      documentId: receipt,
      name: "Receipt, October.png",
      category: "ACCOUNTS_PAYABLE",
      subCategory: "OTHERS_ACCOUNTS_PAYABLE",
      companyId: user.company.id,
      contactIds: [contact.id],
    });
    const detail = await getVaultDocument(user.ctx, receipt);
    expect(detail.document.fileName).toBe("Receipt, October.png");
    expect(detail.document.category).toBe("ACCOUNTS_PAYABLE");
    expect(detail.companyName).toBe("Kopi Lane Holdings Pte. Ltd.");
    expect(detail.contacts.map((c) => c.fullName)).toEqual(["Mei Ling Tan"]);
    expect(detail.history.map((event) => event.eventType)).toContain("COMPANY_CHANGED");
    await updateVaultDocument(user.ctx, { documentId: receipt, name: "Receipt, October.png", category: null, subCategory: null, companyId: null, contactIds: [] });
    expect((await getVaultDocument(user.ctx, receipt)).contacts).toHaveLength(0);
  });

  it("refuses a contact id that is not in the workspace", async () => {
    const { user, receipt } = await seed();
    await expect(
      updateVaultDocument(user.ctx, { documentId: receipt, name: "x.png", category: null, subCategory: null, companyId: null, contactIds: ["missing-contact"] }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("tags", () => {
  it("creates a tag once, reuses it for another document and removes it again", async () => {
    // Receipt and invoice have no company, so they share the workspace-level tag.
    const { user, receipt, invoice } = await seed();
    const first = await addVaultTag(user.ctx, { documentId: receipt, name: "FY2026" });
    const again = await addVaultTag(user.ctx, { documentId: receipt, name: "FY2026" });
    expect(again.tagId).toBe(first.tagId);
    const second = await addVaultTag(user.ctx, { documentId: invoice, name: "FY2026" });
    expect(second.tagId).toBe(first.tagId);
    const tag = await db.documentTag.findFirstOrThrow({ where: { id: first.tagId } });
    expect(tag.usageCount).toBe(2);
    expect((await getVaultDocument(user.ctx, receipt)).tags.map((t) => t.name)).toEqual(["FY2026"]);
    await removeVaultTag(user.ctx, { documentId: receipt, tagId: first.tagId });
    expect((await getVaultDocument(user.ctx, receipt)).tags).toHaveLength(0);
    const filtered = await listVaultDocuments(user.ctx, { withCounts: true, tagId: first.tagId });
    expect(filtered.rows.map((row) => row.id)).toEqual([invoice]);
  });
});

describe("links", () => {
  it("links two documents once, shows the link on both sides, and unlinks", async () => {
    const { user, agreement, invoice } = await seed();
    const { linkId } = await linkVaultDocument(user.ctx, { documentId: invoice, targetDocumentId: agreement, linkType: "RELATED" });
    await expect(
      linkVaultDocument(user.ctx, { documentId: invoice, targetDocumentId: agreement, linkType: "RELATED" }),
    ).rejects.toBeInstanceOf(ConflictError);
    const fromInvoice = await getVaultDocument(user.ctx, invoice);
    expect(fromInvoice.links[0]).toMatchObject({ linkId, direction: "to", otherDocumentId: agreement });
    const fromAgreement = await getVaultDocument(user.ctx, agreement);
    expect(fromAgreement.links[0]).toMatchObject({ direction: "from", otherFileName: "Harbourline invoice HL-1042.pdf" });
    await unlinkVaultDocument(user.ctx, { documentId: agreement, linkId });
    expect((await getVaultDocument(user.ctx, invoice)).links).toHaveLength(0);
  });

  it("refuses a link from a document to itself", async () => {
    const { user, agreement } = await seed();
    await expect(
      linkVaultDocument(user.ctx, { documentId: agreement, targetDocumentId: agreement, linkType: "RELATED" }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("duplicate decisions", () => {
  it("confirms a suspected copy and records the decision", async () => {
    const { user } = await seed();
    const bytes = makePngBytes(64, 64);
    const original = await upload(user.ctx, "Scan.png", bytes);
    const copy = await upload(user.ctx, "Scan (1).png", bytes);
    const result = await decideVaultDuplicate(user.ctx, { documentId: copy.documentId, decision: "CONFIRM_DUPLICATE" });
    expect(result.status).toBe("CONFIRMED");
    const detail = await getVaultDocument(user.ctx, copy.documentId);
    expect(detail.duplicates.decisions[0].decision).toBe("CONFIRM_DUPLICATE");
    expect(detail.duplicates.original?.documentId).toBe(original.documentId);
    await expect(decideVaultDuplicate(user.ctx, { documentId: original.documentId, decision: "REJECT_DUPLICATE" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("marks a new version: the copy replaces the original and the original is no longer the latest", async () => {
    const { user } = await seed();
    const bytes = makePngBytes(80, 40);
    const original = await upload(user.ctx, "Policy.png", bytes);
    const copy = await upload(user.ctx, "Policy v2.png", bytes);
    await decideVaultDuplicate(user.ctx, { documentId: copy.documentId, decision: "MARK_AS_NEW_VERSION" });
    const latest = await db.document.findFirstOrThrow({ where: { id: copy.documentId } });
    expect(latest.version).toBe(2);
    expect(latest.previousVersionId).toBe(original.documentId);
    expect((await db.document.findFirstOrThrow({ where: { id: original.documentId } })).isLatest).toBe(false);
  });
});

describe("delete, restore and the file", () => {
  it("moves a document to the bin, hides its file, and brings it back on restore", async () => {
    const { user, receipt } = await seed();
    await deleteVaultDocument(user.ctx, { documentId: receipt, reason: "Wrong upload" });
    expect((await listVaultDocuments(user.ctx, { withCounts: true })).rows.map((row) => row.id)).not.toContain(receipt);
    await expect(getVaultDocumentFile(user.ctx, receipt)).rejects.toBeInstanceOf(NotFoundError);
    const deleted = await getVaultDocument(user.ctx, receipt);
    expect(deleted.document.deletedReason).toBe("Wrong upload");
    await restoreVaultDocument(user.ctx, { documentId: receipt });
    expect((await listVaultDocuments(user.ctx, { withCounts: true })).rows.map((row) => row.id)).toContain(receipt);
  });

  it("refuses to delete without vault delete", async () => {
    const { user, receipt } = await seed();
    const reader = { ...user.ctx, roleId: null as unknown as string };
    await expect(deleteVaultDocument(reader, { documentId: receipt })).rejects.toBeInstanceOf(PermissionError);
  });

  it("returns the stored bytes of a live document", async () => {
    const { user, receipt } = await seed();
    const { bytes } = await getVaultDocumentFile(user.ctx, receipt);
    expect(bytes.byteLength).toBeGreaterThan(0);
  });
});
