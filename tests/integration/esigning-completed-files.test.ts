import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import JSZip from "jszip";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { getIssuedArtifactFile } from "@/server/esigning/get-issued-artifact-file";
import { buildCompletedZip } from "@/server/esigning/build-completed-zip";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { loadCompletedFiles } from "@/server/esigning/load-completed-files";
import { storeFile } from "@/lib/storage/store-file";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { completeEnvelope } from "./helpers/complete-envelope";
import { makeMembership } from "./helpers/make-membership";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// The files a person downloads from a completed envelope: the names the screen shows are the names the zip and the download use.
const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let other: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-completed-files-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-completed-files", GRANTS);
  other = await makeVaultUser("esign-completed-files-other", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, other.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

describe("the files of a completed envelope", () => {
  it("the zip holds the names the list shows: the signed copy and the certificate", async () => {
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true, fileName: "Lease.pdf" });
    const files = await loadCompletedFiles(staff.ctx, await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } }));
    const listed = [...files.documents, ...(files.certificate ? [files.certificate] : [])].map((file) => file.name);
    expect(listed).toEqual(["Lease (signed).pdf", expect.stringMatching(/^Certificate .+\.pdf$/)]);

    const zip = await buildCompletedZip(staff.ctx, { envelopeId });
    const entries = Object.keys((await JSZip.loadAsync(zip.bytes)).files);
    expect(entries.sort()).toEqual([...listed].sort());
    expect(zip.name).toMatch(/^Signed documents .+\.zip$/);
  });

  it("the list's Documents popup offers the same finished files, under the same names", async () => {
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true, fileName: "Tenancy.pdf" });
    const files = await loadCompletedFiles(staff.ctx, await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } }));
    const { rows } = await listEnvelopes(staff.ctx, {}, { followUp: true });
    const listed = rows.find((row) => row.id === envelopeId)!.followUp!.documents;
    // The signed copy ends with the certificate or stands beside it, as the envelope page shows it.
    const expected = [...files.documents, ...(files.certificate && files.showCertificate ? [files.certificate] : [])];
    expect(listed.map((item) => [item.name, item.artifactId, item.blocked])).toEqual(expected.map((file) => [file.name, file.artifactId, null]));
    for (const item of listed) {
      expect((await getIssuedArtifactFile(staff.ctx, { envelopeId, artifactId: item.artifactId! })).name).toBe(item.name);
    }
  });

  it("numbers a repeated name, and the zip and the single download use the numbered name", async () => {
    const { envelopeId, documentId } = await completeEnvelope(staff, { withCompany: true, fileName: "Deed.pdf" });
    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    const first = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { id: documentId } });
    // A second document of the same name, with its own signed copy stored under the same name.
    const second = await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: staff.workspaceId, envelopeId, sourceKind: first.sourceKind, storedFileId: first.storedFileId, fileName: first.fileName,
        originalFileName: first.originalFileName, originalHash: first.originalHash, pageCount: first.pageCount, fileSize: first.fileSize,
        sortOrder: first.sortOrder + 1, visibility: first.visibility,
      },
    });
    const bytes = await makePdfBytes(["Made-up second signed copy"]);
    const stored = await storeFile(staff.ctx, { name: "Deed (signed).pdf", mimeType: "application/pdf", bytes });
    const artifact = await getScopedDb(staff.ctx).esigningIssuedArtifact.create({
      data: {
        workspaceId: staff.workspaceId, envelopeId, documentId: second.id, storedFileId: stored.id, version: envelope.currentArtifactVersion ?? 1,
        kind: "SIGNED_DOCUMENT", sha256: createHash("sha256").update(bytes).digest("hex"), byteSize: bytes.byteLength, rendererVersion: 1, sourceDigests: {},
      },
    });

    const files = await loadCompletedFiles(staff.ctx, envelope);
    expect(files.documents.map((file) => file.name)).toEqual(["Deed (signed).pdf", "Deed (signed) (2).pdf"]);
    const zip = await buildCompletedZip(staff.ctx, { envelopeId });
    expect(Object.keys((await JSZip.loadAsync(zip.bytes)).files)).toContain("Deed (signed) (2).pdf");
    expect((await getIssuedArtifactFile(staff.ctx, { envelopeId, artifactId: artifact.id })).name).toBe("Deed (signed) (2).pdf");
  });

  it("refuses a person without e-signing read, an envelope that is not completed, and a person in another workspace", async () => {
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true });
    const role = await makeRole(staff.workspaceId, [["esigning", "CREATE"]]);
    const noRead = await makeUser({ name: "Arun Nair" });
    await makeMembership(noRead.id, staff.workspaceId, role.id);
    await expect(buildCompletedZip(personCtx(noRead.id, staff.workspaceId, role.id), { envelopeId })).rejects.toThrow();

    const draft = await createEnvelopeDraft(staff.ctx, { title: "Not finished", companyId: staff.company.id });
    await expect(buildCompletedZip(staff.ctx, { envelopeId: draft.envelopeId })).rejects.toThrow("Only a completed envelope has files to download.");

    await expect(buildCompletedZip(other.ctx, { envelopeId })).rejects.toThrow("Envelope not found.");
  });

  it("a combined file replaces the signed copy and the certificate is then only in the zip, with the combined file's name", async () => {
    const { envelopeId } = await completeEnvelope(staff, { withCompany: true, fileName: "Deed.pdf" });
    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    const document = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } });
    // Completion made the combined file itself.
    const combined = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, documentId: document.id, kind: "DOCUMENT_WITH_CERTIFICATE" } });

    const files = await loadCompletedFiles(staff.ctx, envelope);
    expect(files.documents.map((file) => [file.artifactId, file.name])).toEqual([[combined.id, "Deed (signed).pdf"]]);
    expect(files.showCertificate).toBe(false);

    const zip = await buildCompletedZip(staff.ctx, { envelopeId });
    const entries = Object.keys((await JSZip.loadAsync(zip.bytes)).files);
    expect(entries).toContain("Deed (signed).pdf");
    expect(entries.filter((name) => name.startsWith("Certificate ")).length).toBe(1);

    const download = await getIssuedArtifactFile(staff.ctx, { envelopeId, artifactId: combined.id });
    expect(download.name).toBe("Deed (signed).pdf");
  });
});
