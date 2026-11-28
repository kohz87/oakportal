import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { decideVaultDuplicate } from "@/server/vault/decide-vault-duplicate";
import { deleteVaultDocument } from "@/server/vault/delete-vault-document";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { restoreVaultDocument } from "@/server/vault/restore-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { archivePartial } from "@/server/templates/archive-partial";
import { archiveTemplate } from "@/server/templates/archive-template";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-ver-"));
  process.env.STORAGE_PATH = storageDir;
});
afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = ["vault", "templates", "partials"].flatMap((r) =>
  (["CREATE", "READ", "UPDATE", "DELETE"] as const).map((a) => [r, a] as [string, typeof a]),
);

function put(ctx: Parameters<typeof uploadVaultDocument>[0], name: string, bytes: Uint8Array) {
  return uploadVaultDocument(ctx, { file: { name, type: "", bytes }, companyId: null, category: null, source: "STAFF" });
}

describe("M20: binning a new version", () => {
  it("makes the replaced document the latest again, and reverses on restore", async () => {
    const user = await makeVaultUser("ver-bin", GRANTS);
    const bytes = makePngBytes(90, 50);
    const original = await put(user.ctx, "Kopi Lane lease.png", bytes);
    const copy = await put(user.ctx, "Kopi Lane lease v2.png", bytes);
    await decideVaultDuplicate(user.ctx, { documentId: copy.documentId, decision: "MARK_AS_NEW_VERSION" });
    await deleteVaultDocument(user.ctx, { documentId: copy.documentId, reason: "Wrong file" });
    const ids = (await listVaultDocuments(user.ctx, {})).rows.map((r) => r.id);
    expect(ids).toContain(original.documentId);
    expect(ids).not.toContain(copy.documentId);
    await restoreVaultDocument(user.ctx, { documentId: copy.documentId });
    const after = (await listVaultDocuments(user.ctx, {})).rows.map((r) => r.id);
    expect(after).toContain(copy.documentId);
    expect(after).not.toContain(original.documentId);
    expect((await db.document.findFirstOrThrow({ where: { id: original.documentId } })).isLatest).toBe(false);
  });
});

describe("M21: archiving a partial live templates use", () => {
  it("is refused while a live template uses it, and allowed once the template is archived", async () => {
    const user = await makeVaultUser("partial-in-use", GRANTS);
    const partial = await createPartial(user.ctx, { name: "signature-block", category: "OTHER", displayName: "Signature block" });
    if (partial.kind !== "done") throw new Error("expected a created partial");
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{> signature-block}}" }] }] };
    const template = await createTemplate(user.ctx, { name: "Harbourline resolution", category: "RESOLUTION", pageSize: "A4", contentJson: doc });
    await expect(archivePartial(user.ctx, partial.value.id)).rejects.toThrow(ConflictError);
    await expect(archivePartial(user.ctx, partial.value.id)).rejects.toThrow(/Harbourline resolution/);
    await archiveTemplate(user.ctx, template.value.id);
    await archivePartial(user.ctx, partial.value.id);
  });
});
