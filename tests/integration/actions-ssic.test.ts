import { PermissionError } from "@/lib/errors";
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The Setup SSIC actions and the company picker's search action, through their forms. Every name is a made-up test value.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { saveSsicAction } from "@/app/(staff)/setup/ssic/actions/save-ssic-action";
import { importSsicCsvAction } from "@/app/(staff)/setup/ssic/actions/import-ssic-csv-action";
import { searchSsicAction } from "@/app/(staff)/companies/actions/search-ssic-action";

const workspaces: string[] = [];
let workspaceId = "";
let manager: Ctx;
let viewer: Ctx;
let picker: Ctx;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

function csvForm(text: string): FormData {
  const data = new FormData();
  data.set("file", new File([text], "ssic.csv", { type: "text/csv" }));
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("ssic-actions");
  workspaces.push(ws.id);
  workspaceId = ws.id;
  const managerRole = await makeRole(ws.id, [["catalog", "READ"], ["catalog", "CREATE"], ["catalog", "UPDATE"], ["catalog", "DELETE"]]);
  const viewerRole = await makeRole(ws.id, [["catalog", "READ"]]);
  const pickerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const users = await Promise.all([1, 2, 3].map((n) => makeUser({ name: "ZZ UX TEST Person " + n })));
  await makeMembership(users[0]!.id, ws.id, managerRole.id);
  await makeMembership(users[1]!.id, ws.id, viewerRole.id);
  await makeMembership(users[2]!.id, ws.id, pickerRole.id);
  manager = personCtx(users[0]!.id, ws.id, managerRole.id);
  viewer = personCtx(users[1]!.id, ws.id, viewerRole.id);
  picker = personCtx(users[2]!.id, ws.id, pickerRole.id);
  await db.ssicCode.create({ data: { workspaceId: ws.id, code: "62011", description: "Software development" } });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("saveSsicAction", () => {
  it("adds a code, then changes it by its id", async () => {
    mocks.requireCtx.mockResolvedValue(manager);
    expect(await saveSsicAction(null, form({ code: "62012", description: "Computer programming" }))).toEqual({ ok: true });
    const row = await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "62012" } });
    expect(await saveSsicAction(null, form({ ssicId: row.id, code: "62012", description: "Computer programming services" }))).toEqual({ ok: true });
    expect((await db.ssicCode.findUniqueOrThrow({ where: { id: row.id } })).description).toBe("Computer programming services");
  });

  it("refuses a viewer with a form error and writes nothing", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    const result = await saveSsicAction(null, form({ code: "99010", description: "Viewer" }));
    expect(result.ok).toBe(false);
    expect(await db.ssicCode.count({ where: { workspaceId, code: "99010" } })).toBe(0);
  });
});

describe("importSsicCsvAction", () => {
  it("reports 2 added and 1 skipped for a header, a section row and a quoted comma", async () => {
    mocks.requireCtx.mockResolvedValue(manager);
    const text = 'code,description\nA,Agriculture\n47911,"Retail sale via mail order, online"\n47912,Retail sale over the internet\n';
    const result = await importSsicCsvAction(null, csvForm(text));
    expect(result).toMatchObject({ ok: true, added: 2, skipped: 1 });
    expect((await db.ssicCode.findFirstOrThrow({ where: { workspaceId, code: "47911" } })).description).toBe("Retail sale via mail order, online");
  });

  it("refuses an empty file and a file over 1 MB with nothing written", async () => {
    mocks.requireCtx.mockResolvedValue(manager);
    const before = await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } });
    const empty = await importSsicCsvAction(null, csvForm(""));
    expect(empty.ok).toBe(false);
    const big = await importSsicCsvAction(null, csvForm("x".repeat(2 * 1024 * 1024)));
    expect(big.ok).toBe(false);
    expect(await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } })).toBe(before);
  });
});

describe("importSsicCsvAction: who and what is read", () => {
  // REGRESSION: the file used to be read and parsed before anyone checked who was signed in.
  it("refuses a signed-out caller before reading the file, and writes nothing", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const before = await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } });
    const bad = new FormData();
    // Not valid UTF-8: a signed-out caller must get the sign-in refusal, not the file message.
    bad.set("file", new File([new Uint8Array([0x43, 0xe9, 0xff, 0xfe])], "list.csv", { type: "text/csv" }));
    const result = await importSsicCsvAction(null, bad);
    expect(result).toMatchObject({ ok: false, error: "Sign in to continue." });
    expect(await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } })).toBe(before);
  });

  it("refuses a file that is not UTF-8 text with a plain message and writes nothing", async () => {
    mocks.requireCtx.mockResolvedValue(manager);
    const before = await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } });
    const bad = new FormData();
    bad.set("file", new File([new Uint8Array([0x34, 0x37, 0x39, 0x31, 0x31, 0x2c, 0xe9, 0xff])], "list.csv", { type: "text/csv" }));
    const result = await importSsicCsvAction(null, bad);
    expect(result).toMatchObject({ ok: false, error: "Save the file as CSV UTF-8 and try again." });
    expect(await db.ssicCode.count({ where: { workspaceId: manager.workspaceId } })).toBe(before);
  });
});

describe("searchSsicAction", () => {
  it("returns matches for a picker", async () => {
    mocks.requireCtx.mockResolvedValue(picker);
    expect((await searchSsicAction("soft")).map((r) => r.code)).toContain("62011");
  });

  it("returns no matches for a person without company access", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    expect(await searchSsicAction("soft")).toEqual([]);
  });
});
