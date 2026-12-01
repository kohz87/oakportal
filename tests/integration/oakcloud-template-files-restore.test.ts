import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { markStaleImportsFailed } from "@/server/migration-import/lock/mark-stale-imports-failed";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { db } from "@/lib/db/client";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { buildBackupManifest } from "../../scripts/migration/fixture/backup/build-backup-manifest";
import { writeOakcloudArchive } from "../../scripts/migration/fixture/backup/archive-writer";
import { toImportView } from "@/server/migration-import/record/to-import-view";
import { switchableBackupWorkspaces } from "@/server/migration-import/template-files/switchable-backup-workspaces";
import { startTemplateFilesRestore } from "@/server/migration-import/template-files/start-template-files-restore";
import { uploadOakcloudBackup } from "@/server/migration-import/upload/upload-oakcloud-backup";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const PASSWORD = "Harbourline template password 2291";
const sha = (text: string): string => createHash("sha256").update(text).digest("hex");

let storage: string;
let ws: TestWorkspace;
let adminCtx: Ctx;
let plainCtx: Ctx;
let other: TestWorkspace;
let third: TestWorkspace;
let thirdAdminCtx: Ctx;
let importId = "";
let provider: LocalDiskProvider;
let key: (name: string) => string;
let otherKey = "";
const GOOD = "good template bytes";
const KEPT_IN_BACKUP = "older bytes in the backup";
const WRONG_IN_BACKUP = "bytes that are not the recorded file";
const PIN = "pinned partial bytes";

function oakDoc(name: string, text: string) {
  return { oakDoc: { storageKey: key(name), sha256: sha(text), fileSize: Buffer.byteLength(text) }, oakDocPartials: [] };
}

async function buildBackup(path: string): Promise<void> {
  const files: Record<string, string> = {
    [key("good")]: GOOD,
    [key("kept")]: KEPT_IN_BACKUP,
    [key("wrong")]: WRONG_IN_BACKUP,
    [ws.workspaceId + "/template-partials/p1/oakdoc/pin.docx"]: PIN,
    [otherKey]: "other workspace bytes",
  };
  const manifest = buildBackupManifest({
    backupId: "tpl-1",
    name: "Made-up template backup",
    createdAt: "2026-11-27T00:00:00.000Z",
    migrations: [],
    workspaces: [{ id: ws.workspaceId, name: "Kopi Lane Holdings" }, { id: other.workspaceId, name: "Harbourline Pte Ltd" }],
    tables: [],
    files: Object.entries(files).map(([k, text]) => ({ key: k, size: Buffer.byteLength(text), contentType: "application/octet-stream", sha256: sha(text) })),
    lockedSecrets: 0,
  });
  await writeOakcloudArchive(path, PASSWORD, [
    ...Object.entries(files).map(([k, text]) => ({ name: "files/" + k, data: Buffer.from(text) })),
    { name: "manifest.json", data: Buffer.from(JSON.stringify(manifest)) },
  ]);
}

async function restore(ctx: Ctx, password = PASSWORD) {
  const started = await startTemplateFilesRestore(ctx, { importId, password });
  if (started.kind !== "started") throw new Error("expected the restore to start");
  await started.finished;
  return (await db.oakcloudImport.findUniqueOrThrow({ where: { id: importId } })).runNotes.join(" | ");
}

beforeAll(async () => {
  storage = await mkdtemp(join(tmpdir(), "oaktpl-restore-"));
  process.env.STORAGE_PATH = storage;
  process.env.OAKCLOUD_IMPORT_ENABLED = "true";
  provider = new LocalDiskProvider(storage);
  ws = await createTestWorkspace(db, "tplrestore");
  other = await createTestWorkspace(db, "tplother");
  third = await createTestWorkspace(db, "tplthird");
  otherKey = other.workspaceId + "/templates/oakdoc/assets/theirs.docx";
  key = (name) => ws.workspaceId + "/templates/oakdoc/assets/" + name + ".docx";
  const admin = await makeUser({ name: "Mei Ling Tan" });
  const plain = await makeUser({ name: "Ravi Menon" });
  const adminRole = await db.role.create({
    data: { workspaceId: ws.workspaceId, name: "Admin", description: "Test admin", isSystem: true, permissions: { create: [{ resource: "backup", action: "UPDATE" }] } },
  });
  const plainRole = await makeRole(ws.workspaceId, [["backup", "UPDATE"]]);
  await db.membership.create({ data: { userId: admin.id, workspaceId: ws.workspaceId, roleId: adminRole.id } });
  await db.membership.create({ data: { userId: plain.id, workspaceId: ws.workspaceId, roleId: plainRole.id } });
  adminCtx = personCtx(admin.id, ws.workspaceId, adminRole.id);
  plainCtx = personCtx(plain.id, ws.workspaceId, plainRole.id);
  const rows: Array<[string, unknown]> = [
    ["Good template", oakDoc("good", GOOD)],
    ["Already stored template", oakDoc("kept", "the file already on the server")],
    ["Wrong bytes template", oakDoc("wrong", "the recorded file")],
    ["Not in backup template", oakDoc("gone", "nobody has this")],
    ["Outside template", { oakDoc: { storageKey: "other-workspace/templates/oakdoc/assets/x.docx", sha256: sha("x"), fileSize: 1 }, oakDocPartials: [] }],
    ["Pinned template", { ...oakDoc("pinned", "unused"), oakDocPartials: [{ partialId: "p1", version: 1, sha256: sha(PIN), storageKey: ws.workspaceId + "/template-partials/p1/oakdoc/pin.docx", nested: [] }] }],
  ];
  for (const [name, contentJson] of rows) {
    await db.documentTemplate.create({ data: { workspaceId: ws.workspaceId, name, content: "", contentJson: contentJson as object, createdById: adminCtx.userId ?? "" } });
  }
  await db.documentTemplate.create({ data: { workspaceId: other.workspaceId, name: "Theirs", content: "", contentJson: { oakDoc: { storageKey: otherKey, sha256: sha("other workspace bytes"), fileSize: 21 }, oakDocPartials: [] }, createdById: adminCtx.userId ?? "" } });
  // The same Admin also administers a workspace that the backup does not hold (it lists ws and other only).
  const thirdRole = await db.role.create({
    data: { workspaceId: third.workspaceId, name: "Admin", description: "Test admin", isSystem: true, permissions: { create: [{ resource: "backup", action: "UPDATE" }] } },
  });
  await db.membership.create({ data: { userId: admin.id, workspaceId: third.workspaceId, roleId: thirdRole.id } });
  thirdAdminCtx = personCtx(admin.id, third.workspaceId, thirdRole.id);
  await provider.put(key("kept"), Buffer.from("the file already on the server"));
  const archive = join(storage, "build.oakbackup");
  await buildBackup(archive);
  const bytes = await readFile(archive);
  const row = await uploadOakcloudBackup(adminCtx, {
    body: new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(bytes)); c.close(); } }),
    fileName: "Kopi Lane templates.oakbackup",
    declaredBytes: null,
  });
  importId = row.id;
});

afterAll(async () => {
  await db.oakcloudImport.deleteMany({ where: { startedInWorkspaceId: ws.workspaceId } });
  await db.documentTemplate.deleteMany({ where: { workspaceId: { in: [ws.workspaceId, other.workspaceId] } } });
  await deleteTestWorkspace(db, other.workspaceId);
  await db.membership.deleteMany({ where: { workspaceId: { in: [ws.workspaceId, third.workspaceId] } } });
  await deleteTestWorkspace(db, third.workspaceId);
  await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
  await rm(storage, { recursive: true, force: true });
  delete process.env.OAKCLOUD_IMPORT_ENABLED;
});

describe("restore template files", () => {
  it("is for Admins only", async () => {
    await expect(startTemplateFilesRestore(plainCtx, { importId, password: PASSWORD })).rejects.toThrow(PermissionError);
    await expect(startTemplateFilesRestore(adminCtx, { importId, password: "" })).rejects.toThrow(ValidationError);
  });

  it("copies only the missing files that match, never overwrites, and leaves the database alone", async () => {
    const before = JSON.stringify(await db.documentTemplate.findMany({ where: { workspaceId: ws.workspaceId }, orderBy: { name: "asc" } }));
    const note = await restore(adminCtx);
    expect(note).toBe(
      "Template files: 7 used (2 restored, 1 already there, 2 not in the backup, 1 not copied because they did not match their record, "
        + "1 refused because the record points outside the template folders). Skipped (other workspace): 1.",
    );
    expect(await provider.exists(otherKey)).toBe(false);
    expect(Buffer.from(await provider.get(key("good"))).toString()).toBe(GOOD);
    expect(Buffer.from(await provider.get(ws.workspaceId + "/template-partials/p1/oakdoc/pin.docx")).toString()).toBe(PIN);
    expect(Buffer.from(await provider.get(key("kept"))).toString()).toBe("the file already on the server");
    expect(await provider.exists(key("wrong"))).toBe(false);
    expect(await provider.exists(key("gone"))).toBe(false);
    expect(await provider.exists("other-workspace/templates/oakdoc/assets/x.docx")).toBe(false);
    expect(JSON.stringify(await db.documentTemplate.findMany({ where: { workspaceId: ws.workspaceId }, orderBy: { name: "asc" } }))).toBe(before);
    expect(await readdir(join(storage, "imports", "staging")).catch(() => [])).toEqual([]);
  });

  it("restores nothing the second time, keeps the password out of the audit log and audits the run", async () => {
    const note = await restore(adminCtx);
    expect(note).toContain("7 used (3 already there, 2 not in the backup");
    expect(note).not.toContain("restored");
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: { startsWith: "OAKCLOUD_IMPORT_TEMPLATE_FILES_" } } });
    expect(audit.map((a) => a.action)).toEqual(expect.arrayContaining(["OAKCLOUD_IMPORT_TEMPLATE_FILES_STARTED", "OAKCLOUD_IMPORT_TEMPLATE_FILES_FINISHED"]));
    expect(JSON.stringify(audit)).not.toContain(PASSWORD);
  });

  it("says so when the password is wrong, writes a failed audit entry without the password and changes nothing", async () => {
    const note = await restore(adminCtx, "not the password");
    expect(note).toBe("Template files: the restore did not finish. Wrong backup password, or the backup file is damaged.");
    const failed = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: "OAKCLOUD_IMPORT_TEMPLATE_FILES_FAILED" } });
    expect(failed).toHaveLength(1);
    expect(JSON.stringify(failed)).not.toContain("not the password");
    expect(JSON.stringify(failed)).not.toContain(PASSWORD);
  });

  it("is busy while another import, preview or restore holds the lock, and starts nothing", async () => {
    const lock = await acquireInstallImportLock();
    try {
      const before = await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "OAKCLOUD_IMPORT_TEMPLATE_FILES_STARTED" } });
      expect((await startTemplateFilesRestore(adminCtx, { importId, password: PASSWORD })).kind).toBe("busy");
      expect(await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "OAKCLOUD_IMPORT_TEMPLATE_FILES_STARTED" } })).toBe(before);
    } finally {
      await lock?.release();
    }
  });

  it("replaces a running line left by a crash when the lock is next taken", async () => {
    const row = await db.oakcloudImport.findUniqueOrThrow({ where: { id: importId } });
    await db.oakcloudImport.update({ where: { id: importId }, data: { runNotes: [...row.runNotes, "Template files: the restore is running."] } });
    await markStaleImportsFailed();
    const notes = (await db.oakcloudImport.findUniqueOrThrow({ where: { id: importId } })).runNotes;
    expect(notes).not.toContain("Template files: the restore is running.");
    expect(notes).toContain("Template files: the restore was interrupted. Run it again.");
  });

  it("a person who is not an Admin of the workspace writes nothing", async () => {
    await provider.remove(key("good"));
    await expect(startTemplateFilesRestore(plainCtx, { importId, password: PASSWORD })).rejects.toThrow(PermissionError);
    expect(await provider.exists(key("good"))).toBe(false);
    expect(await restore(adminCtx)).toContain("1 restored");
    expect(await provider.exists(otherKey)).toBe(false);
  });

  it("run in a workspace the backup does not hold, keeps only a generic note and workspace ids; names show only to a viewer who can switch to them", async () => {
    const started = await startTemplateFilesRestore(thirdAdminCtx, { importId, password: PASSWORD });
    if (started.kind !== "started") throw new Error("expected the restore to start");
    await started.finished;
    const row = await db.oakcloudImport.findUniqueOrThrow({ where: { id: importId } });
    const notes = row.runNotes.join(" | ");
    const current = await db.workspace.findUniqueOrThrow({ where: { id: ws.workspaceId }, select: { name: true } });
    const theirs = await db.workspace.findUniqueOrThrow({ where: { id: other.workspaceId }, select: { name: true } });
    expect(notes).toContain("Template files: this backup has no data for this workspace.");
    for (const name of [current.name, theirs.name, "Harbourline Pte Ltd", "Kopi Lane Holdings"]) expect(notes).not.toContain(name);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: third.workspaceId, resourceId: importId }, orderBy: { at: "desc" } });
    expect(audit).not.toBeNull();
    expect(JSON.stringify(audit)).not.toContain(current.name);
    const view = toImportView(row);
    expect([...view.backupWorkspaceIds].sort()).toEqual([ws.workspaceId, other.workspaceId].sort());
    expect(view.notes.join(" ")).not.toContain("backup workspaces");
    // A member of one of the backup's workspaces is told its current name; a stranger is told nothing by name.
    expect(await switchableBackupWorkspaces(adminCtx.userId, view.backupWorkspaceIds)).toEqual([current.name]);
    const stranger = await makeUser({ name: "Siti Ahmad" });
    expect(await switchableBackupWorkspaces(stranger.id, view.backupWorkspaceIds)).toEqual([]);
    expect(await provider.exists(otherKey)).toBe(false);
  });

});
