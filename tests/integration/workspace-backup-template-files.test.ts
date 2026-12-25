import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
const sha = (text: string): string => createHash("sha256").update(text).digest("hex");
const bytesOf = (text: string) => new TextEncoder().encode(text);

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
let workspaceId = "";

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-backup-templates-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, 120_000);

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

describe("workspace backup and restore carry Word template files", () => {
  it("backs up the files templates and partials point at, and puts back the ones that are gone or changed", async () => {
    const base = await createTestWorkspace(db, "tplbackup");
    workspaceId = base.workspaceId;
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, FULL as unknown as [string, "READ"][]);
    await makeMembership(user.id, workspaceId, role.id);
    const ctx = personCtx(user.id, workspaceId, role.id);
    const provider = getStorageProvider();
    const goneKey = workspaceId + "/templates/oakdoc/assets/gone.docx";
    const keptKey = workspaceId + "/templates/oakdoc/assets/kept.docx";
    const pinKey = workspaceId + "/template-partials/p1/oakdoc/" + sha("pin") + ".docx";
    const noFileKey = workspaceId + "/templates/oakdoc/assets/nofile.docx";
    await provider.put(goneKey, bytesOf("gone"));
    await provider.put(keptKey, bytesOf("kept"));
    await provider.put(pinKey, bytesOf("pin"));
    const doc = (key: string, text: string) => ({ storageKey: key, sha256: sha(text), fileSize: text.length });
    await db.documentTemplate.create({ data: { workspaceId, name: "Gone", content: "", createdById: user.id, contentJson: { oakDoc: doc(goneKey, "gone"), oakDocPartials: [{ partialId: "p1", version: 1, sha256: sha("pin"), storageKey: pinKey, nested: [] }] } } });
    await db.documentTemplate.create({ data: { workspaceId, name: "Kept", content: "", createdById: user.id, contentJson: { oakDoc: doc(keptKey, "kept"), oakDocPartials: [] } } });
    await db.documentTemplate.create({ data: { workspaceId, name: "No file", content: "", createdById: user.id, contentJson: { oakDoc: doc(noFileKey, "none"), oakDocPartials: [] } } });

    const backup = await createWorkspaceBackup(ctx, { name: "With templates", backupType: "MANUAL" });
    expect(backup.status).toBe("COMPLETED");
    expect(backup.errorMessage).toBe("1 Word template file was missing or changed on disk and is not in this backup.");
    const preview = await previewWorkspaceRestore(ctx, { backupId: backup.id });
    expect(preview.templateFiles).toEqual({ inBackup: 3, leftOut: 1 });

    await provider.remove(goneKey);
    await provider.remove(pinKey);
    await provider.put(keptKey, bytesOf("edited since"));
    await restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" });

    expect(Buffer.from(await provider.get(goneKey)).toString()).toBe("gone");
    expect(Buffer.from(await provider.get(pinKey)).toString()).toBe("pin");
    expect(Buffer.from(await provider.get(keptKey)).toString()).toBe("kept");
    expect(await provider.exists(noFileKey)).toBe(false);
  }, 120_000);

  it("also carries the Word files of generated documents, each only to its own document's folder", async () => {
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, FULL as unknown as [string, "READ"][]);
    await makeMembership(user.id, workspaceId, role.id);
    const ctx = personCtx(user.id, workspaceId, role.id);
    const provider = getStorageProvider();
    const keyFor = (id: string, name: string) => workspaceId + "/generated-documents/" + id + "/oakdoc/" + name + ".docx";
    const record = (key: string, text: string) => ({ documentEngine: "OAKDOC", oakDocGenerated: { storageKey: key, sha256: sha(text), fileSize: text.length, fileName: "A.docx" } });
    const make = (id: string, key: string, text: string) =>
      db.generatedDocument.create({ data: { id, workspaceId, title: id, content: "", createdById: user.id, metadata: record(key, text) } });
    await make("bgd-ok", keyFor("bgd-ok", "a"), "generated one");
    await make("bgd-crossed", keyFor("bgd-ok", "x"), "someone else's");
    await provider.put(keyFor("bgd-ok", "a"), bytesOf("generated one"));
    await provider.put(keyFor("bgd-ok", "x"), bytesOf("someone else's"));
    const backup = await createWorkspaceBackup(ctx, { name: "With generated files", backupType: "MANUAL" });
    expect(backup.status).toBe("COMPLETED");
    await provider.remove(keyFor("bgd-ok", "a"));
    await provider.remove(keyFor("bgd-ok", "x"));
    await restoreWorkspaceBackup(ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect(Buffer.from(await provider.get(keyFor("bgd-ok", "a"))).toString()).toBe("generated one");
    expect(await provider.exists(keyFor("bgd-ok", "x"))).toBe(false);
  }, 120_000);

  it("fails, and does not call a Word file missing, when the disk refuses to read it", async () => {
    const user = await makeUser({ name: "Mei Ling Tan" });
    const role = await makeRole(workspaceId, FULL as unknown as [string, "READ"][]);
    const key = workspaceId + "/templates/oakdoc/assets/unreadable.docx";
    await db.documentTemplate.create({ data: { workspaceId, name: "Unreadable", content: "", createdById: user.id, contentJson: { oakDoc: { storageKey: key, sha256: sha("x"), fileSize: 1 }, oakDocPartials: [] } } });
    // A folder in its place gives a read error that is neither "not there" nor a wrong checksum.
    await mkdir(join(storageDir, key), { recursive: true });
    expect((await createWorkspaceBackup(personCtx(user.id, workspaceId, role.id), {})).status).toBe("FAILED");
  }, 120_000);
});
