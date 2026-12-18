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

// The rename dialog's action: a new name with its effective date. Every name here is a made-up test value.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { renameCompanyAction } from "@/app/(staff)/companies/[id]/actions/rename-company-action";

const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
let companyId: string;
const ORIGINAL = "ZZ UX TEST Rename Pte. Ltd.";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("rename-action");
  workspaces.push(ws.id);
  const editorRole = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const viewerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const users = await Promise.all([1, 2].map((n) => makeUser({ name: "ZZ UX TEST Person " + n })));
  await makeMembership(users[0]!.id, ws.id, editorRole.id);
  await makeMembership(users[1]!.id, ws.id, viewerRole.id);
  editor = personCtx(users[0]!.id, ws.id, editorRole.id);
  viewer = personCtx(users[1]!.id, ws.id, viewerRole.id);
  companyId = (await db.company.create({ data: { workspaceId: ws.id, uen: "ZZ00000003C", name: ORIGINAL, entityType: "PRIVATE_LIMITED", status: "LIVE", incorporationDate: new Date("2020-01-10T00:00:00Z") } })).id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("renameCompanyAction", () => {
  it("renames for an editor and keeps one former name", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    expect(await renameCompanyAction(null, form({ companyId, newName: "ZZ UX TEST Renamed Pte. Ltd.", effectiveDate: "2026-03-05" }))).toEqual({ ok: true });
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe("ZZ UX TEST Renamed Pte. Ltd.");
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(1);
  });

  it("refuses a viewer with a form error and changes nothing", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    const result = await renameCompanyAction(null, form({ companyId, newName: "ZZ UX TEST Viewer Pte. Ltd.", effectiveDate: "2026-03-05" }));
    expect(result.ok).toBe(false);
    expect((await db.company.findUniqueOrThrow({ where: { id: companyId } })).name).toBe("ZZ UX TEST Renamed Pte. Ltd.");
  });

  it("gives a field error on the effective date when it is blank", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const result = await renameCompanyAction(null, form({ companyId, newName: "ZZ UX TEST Blank Date Pte. Ltd.", effectiveDate: "" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors).toHaveProperty("effectiveDate");
  });
});
