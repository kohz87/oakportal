import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { createSsicCode } from "@/server/ssic/create-ssic-code";
import { archiveSsicCode } from "@/server/ssic/archive-ssic-code";
import { importSsicCodes } from "@/server/ssic/import-ssic-codes";
import { listSsicCodes } from "@/server/ssic/list-ssic-codes";
import { restoreSsicCode } from "@/server/ssic/restore-ssic-code";
import { searchSsicCodes } from "@/server/ssic/search-ssic-codes";
import { updateSsicCode } from "@/server/ssic/update-ssic-code";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The workspace SSIC list: maintenance (catalog), the company picker (companies read), permissions, search and import.
// Every name and code here is a made-up test value.
const workspaces: string[] = [];
let manager: Ctx;
let picker: Ctx;
let viewer: Ctx;
let outsider: Ctx;
let other: Ctx;
let workspaceId: string;

async function auditCount(action: string, ws = workspaceId): Promise<number> {
  return db.auditLog.count({ where: { workspaceId: ws, action } });
}

beforeAll(async () => {
  const ws = await makeWorkspace("ssic-list");
  const otherWs = await makeWorkspace("ssic-list-other");
  workspaces.push(ws.id, otherWs.id);
  workspaceId = ws.id;
  const managerRole = await makeRole(ws.id, [
    ["catalog", "READ"],
    ["catalog", "CREATE"],
    ["catalog", "UPDATE"],
    ["catalog", "DELETE"],
    ["companies", "READ"],
  ]);
  const pickerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const viewerRole = await makeRole(ws.id, [["catalog", "READ"]]);
  const emptyRole = await makeRole(ws.id, []);
  const otherRole = await makeRole(otherWs.id, [["catalog", "READ"], ["catalog", "CREATE"], ["catalog", "UPDATE"], ["catalog", "DELETE"], ["companies", "READ"]]);
  const users = await Promise.all([1, 2, 3, 4, 5].map((n) => makeUser({ name: "ZZ UX TEST Person " + n })));
  await makeMembership(users[0]!.id, ws.id, managerRole.id);
  await makeMembership(users[1]!.id, ws.id, pickerRole.id);
  await makeMembership(users[2]!.id, ws.id, viewerRole.id);
  await makeMembership(users[3]!.id, ws.id, emptyRole.id);
  await makeMembership(users[4]!.id, otherWs.id, otherRole.id);
  manager = personCtx(users[0]!.id, ws.id, managerRole.id);
  picker = personCtx(users[1]!.id, ws.id, pickerRole.id);
  viewer = personCtx(users[2]!.id, ws.id, viewerRole.id);
  outsider = personCtx(users[3]!.id, ws.id, emptyRole.id);
  other = personCtx(users[4]!.id, otherWs.id, otherRole.id);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("SSIC list: maintenance", () => {
  it("creates a code and writes one SSIC_CODE_ADDED audit row", async () => {
    const before = await auditCount("SSIC_CODE_ADDED");
    const { id } = await createSsicCode(manager, { code: "62011", description: "Software development" });
    expect(id).toBeTruthy();
    expect(await auditCount("SSIC_CODE_ADDED")).toBe(before + 1);
  });

  it("refuses a 4-digit code, a code with letters and a blank description with field messages", async () => {
    await expect(createSsicCode(manager, { code: "1111", description: "Four digits" })).rejects.toBeInstanceOf(ValidationError);
    await expect(createSsicCode(manager, { code: "6201A", description: "Letters" })).rejects.toBeInstanceOf(ValidationError);
    await expect(createSsicCode(manager, { code: "62013", description: "   " })).rejects.toBeInstanceOf(ValidationError);
  });

  it("refuses a code that is already active, and one that is archived", async () => {
    await expect(createSsicCode(manager, { code: "62011", description: "Again" })).rejects.toBeInstanceOf(ConflictError);
    const { id } = await createSsicCode(manager, { code: "62013", description: "Archived one" });
    await archiveSsicCode(manager, { ssicId: id });
    await expect(createSsicCode(manager, { code: "62013", description: "Again" })).rejects.toThrow("Restore it from Archived");
  });

  it("updates a description, refuses another row's code, and writes nothing when unchanged", async () => {
    const row = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62011" } });
    await updateSsicCode(manager, { ssicId: row.id, code: "62011", description: "Software development services" });
    expect((await db.ssicCode.findUniqueOrThrow({ where: { id: row.id } })).description).toBe("Software development services");
    await createSsicCode(manager, { code: "62012", description: "Computer programming" });
    await expect(updateSsicCode(manager, { ssicId: row.id, code: "62012", description: "Clash" })).rejects.toBeInstanceOf(ConflictError);
    const audits = await auditCount("SSIC_CODE_CHANGED");
    await updateSsicCode(manager, { ssicId: row.id, code: "62011", description: "Software development services" });
    expect(await auditCount("SSIC_CODE_CHANGED")).toBe(audits);
  });

  it("archives a code (hidden from search and the active view) and restores it; archiving twice writes one audit row", async () => {
    const row = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62012" } });
    const archivedBefore = await auditCount("SSIC_CODE_ARCHIVED");
    await archiveSsicCode(manager, { ssicId: row.id });
    await archiveSsicCode(manager, { ssicId: row.id });
    expect(await auditCount("SSIC_CODE_ARCHIVED")).toBe(archivedBefore + 1);
    const active = await listSsicCodes(manager, { show: "active" });
    expect(active.rows.map((r) => r.code)).not.toContain("62012");
    const archived = await listSsicCodes(manager, { show: "archived" });
    expect(archived.rows.map((r) => r.code)).toContain("62012");
    expect((await searchSsicCodes(picker, { q: "62012", limit: 5 })).map((r) => r.code)).not.toContain("62012");
    await restoreSsicCode(manager, { ssicId: row.id });
    expect((await searchSsicCodes(picker, { q: "62012", limit: 5 })).map((r) => r.code)).toContain("62012");
  });
});

describe("SSIC list: another workspace", () => {
  it("refuses to change, archive or restore a code by another workspace's id, and changes nothing", async () => {
    const row = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62011" } });
    await expect(updateSsicCode(other, { ssicId: row.id, code: "62011", description: "Hijacked" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(archiveSsicCode(other, { ssicId: row.id })).rejects.toBeInstanceOf(NotFoundError);
    await expect(restoreSsicCode(other, { ssicId: row.id })).rejects.toBeInstanceOf(NotFoundError);
    const after = await db.ssicCode.findUniqueOrThrow({ where: { id: row.id } });
    expect(after.description).not.toBe("Hijacked");
    expect(after.archivedAt).toBeNull();
  });
});

describe("SSIC list: permissions", () => {
  it("refuses a viewer every write, with nothing written", async () => {
    const before = await db.ssicCode.count({ where: { workspaceId } });
    await expect(createSsicCode(viewer, { code: "99001", description: "Viewer" })).rejects.toBeInstanceOf(PermissionError);
    await expect(importSsicCodes(viewer, { rows: [{ code: "99002", description: "Viewer" }] })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.ssicCode.count({ where: { workspaceId } })).toBe(before);
  });

  it("lets a picker search but not list the maintenance view", async () => {
    expect((await searchSsicCodes(picker, { q: "software", limit: 5 })).length).toBeGreaterThan(0);
    await expect(listSsicCodes(picker, {})).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses a person with no grants from searching", async () => {
    await expect(searchSsicCodes(outsider, { q: "software", limit: 5 })).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses an agent on every write", async () => {
    const agent = { ...manager, actor: "agent" } as Ctx;
    const row = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62011" } });
    await expect(createSsicCode(agent, { code: "99003", description: "Agent" })).rejects.toThrow("Agents cannot change the SSIC list.");
    await expect(updateSsicCode(agent, { ssicId: row.id, code: "62011", description: "Agent" })).rejects.toThrow("Agents cannot change the SSIC list.");
    await expect(archiveSsicCode(agent, { ssicId: row.id })).rejects.toThrow("Agents cannot change the SSIC list.");
    await expect(restoreSsicCode(agent, { ssicId: row.id })).rejects.toThrow("Agents cannot change the SSIC list.");
    await expect(importSsicCodes(agent, { rows: [{ code: "99004", description: "Agent" }] })).rejects.toThrow("Agents cannot change the SSIC list.");
  });
});

describe("SSIC list: search and counts", () => {
  beforeAll(async () => {
    await createSsicCode(manager, { code: "62090", description: "Other computer service activities" });
  });

  it("finds a code by its first digits, with the code match first", async () => {
    const found = await searchSsicCodes(picker, { q: "620", limit: 10 });
    expect(found[0]?.code).toBe("62011");
  });

  it("finds a code by its description, in any case", async () => {
    expect((await searchSsicCodes(picker, { q: "software", limit: 10 })).map((r) => r.code)).toContain("62011");
    expect((await searchSsicCodes(picker, { q: "SOFTWARE", limit: 10 })).map((r) => r.code)).toContain("62011");
  });

  it("honours the limit", async () => {
    expect((await searchSsicCodes(picker, { q: "", limit: 1 })).length).toBe(1);
  });

  it("never returns another workspace's codes, and counts are per workspace", async () => {
    await createSsicCode(other, { code: "62011", description: "Other workspace copy" });
    const found = await searchSsicCodes(picker, { q: "Other workspace", limit: 10 });
    expect(found).toEqual([]);
    const listed = await listSsicCodes(manager, {});
    expect(listed.activeCount).toBe(await db.ssicCode.count({ where: { workspaceId, archivedAt: null } }));
    expect(listed.rows.every((r) => r.description !== "Other workspace copy")).toBe(true);
  });
});

describe("SSIC list: import", () => {
  // One input, used for the first run and for the rerun: 3 new codes, 62011 changed (the repeated row wins), 62090 archived
  // and identical, 47914 identical.
  const IMPORT_ROWS = [
    { code: "47911", description: "Retail sale via mail order" },
    { code: "47912", description: "Retail sale over the internet" },
    { code: "47913", description: "Retail sale via stalls" },
    { code: "62011", description: "Changed description for the list" },
    { code: "62090", description: "Other computer service activities" },
    { code: "47914", description: "Identical description" },
    { code: "62011", description: "Last one wins" },
  ];

  it("reports added, updated, restored and unchanged, with one audit row", async () => {
    const before = await auditCount("SSIC_LIST_IMPORTED");
    await createSsicCode(manager, { code: "47914", description: "Identical description" });
    const archived = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62090" } });
    await archiveSsicCode(manager, { ssicId: archived.id });
    const counts = await importSsicCodes(manager, { rows: IMPORT_ROWS });
    expect(counts).toEqual({ added: 3, updated: 1, restored: 1, unchanged: 1 });
    expect(await auditCount("SSIC_LIST_IMPORTED")).toBe(before + 1);
    expect((await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62011" } })).description).toBe("Last one wins");
  });

  it("writes nothing new when the same input runs again", async () => {
    const before = await auditCount("SSIC_LIST_IMPORTED");
    const counts = await importSsicCodes(manager, { rows: IMPORT_ROWS });
    expect(counts).toEqual({ added: 0, updated: 0, restored: 0, unchanged: 6 });
    expect(await auditCount("SSIC_LIST_IMPORTED")).toBe(before);
  });
});
