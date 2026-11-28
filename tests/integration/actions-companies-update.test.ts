import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// updateCompanyAction: the company form saves through the service and redirects to the company. A viewer gets the
// form error and the company keeps its name; a signed-out caller is refused the same way.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("NEXT_REDIRECT " + url);
  },
  unstable_rethrow: () => {},
}));

import { updateCompanyAction } from "@/app/(staff)/companies/actions/update-company-action";

const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
let companyId: string;
const ORIGINAL = "Kopi Lane Holdings Pte. Ltd.";
const none = {} as never;

function form(name: string): FormData {
  const data = new FormData();
  const fields: Record<string, string> = {
    companyId,
    name,
    uen: "201812345K",
    entityType: "PRIVATE_LIMITED",
    status: "LIVE",
    fye: "",
    ownerUserId: "",
    addrPostalCode: "",
    addrStreetName: "",
    capShares: "",
    capAmount: "",
  };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("action-company");
  workspaces.push(ws.id);
  const editorRole = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const viewerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const editorUser = await makeUser({ name: "Arjun Nair" });
  const viewerUser = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(editorUser.id, ws.id, editorRole.id);
  await makeMembership(viewerUser.id, ws.id, viewerRole.id);
  editor = personCtx(editorUser.id, ws.id, editorRole.id);
  viewer = personCtx(viewerUser.id, ws.id, viewerRole.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: ORIGINAL, entityType: "PRIVATE_LIMITED", status: "LIVE" } });
  companyId = company.id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("updateCompanyAction", () => {
  it("refuses a viewer with the form error and keeps the name", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    const state = await updateCompanyAction(none, form("Kopi Lane Holdings Viewer Edit"));
    expect(state.ok).toBe(false);
    expect(state.error).toBeTruthy();
    expect((await db.company.findFirstOrThrow({ where: { id: companyId } })).name).toBe(ORIGINAL);
  });

  it("refuses a caller with no session", async () => {
    mocks.requireCtx.mockRejectedValue(new PermissionError("Sign in to continue."));
    const state = await updateCompanyAction(none, form("Kopi Lane Holdings Anon Edit"));
    expect(state).toMatchObject({ ok: false, error: "Sign in to continue." });
  });

  it("saves the profile for an editor and redirects to the company", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    await expect(updateCompanyAction(none, form("Kopi Lane Holdings Pte Ltd"))).rejects.toThrow("NEXT_REDIRECT /companies/" + companyId);
    expect((await db.company.findFirstOrThrow({ where: { id: companyId } })).name).toBe("Kopi Lane Holdings Pte Ltd");
  });
});
