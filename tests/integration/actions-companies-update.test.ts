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

// updateCompanyAction: the company edit form saves through the service and redirects to the company. A viewer gets the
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
let editorUserId: string;
const ORIGINAL = "Kopi Lane Holdings Pte. Ltd.";
const none = {} as never;

// The edit page's field set: it has no owner, paid-up capital or UEN fields.
function form(name: string, extra: Record<string, string> = {}): FormData {
  const data = new FormData();
  const fields: Record<string, string> = {
    companyId,
    name,
    entityType: "PRIVATE_LIMITED",
    status: "LIVE",
    fye: "",
    addrPostalCode: "",
    addrStreetName: "",
    ...extra,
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
  editorUserId = editorUser.id;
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

  // REGRESSION: the edit page has no owner or capital fields, so saving it must leave both alone, even when stray capital values are posted.
  it("keeps the owner and the paid-up capital line when the edit form is saved", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    await db.company.update({ where: { id: companyId }, data: { ownerUserId: editorUserId } });
    const line = await db.shareCapital.create({
      data: { workspaceId: editor.workspaceId, companyId, numberOfShares: 100000n, totalValueCents: 10000000n, isPaidUp: true },
    });
    const auditBefore = await db.auditLog.count({ where: { workspaceId: editor.workspaceId, resourceId: companyId } });
    await expect(updateCompanyAction(none, form("Kopi Lane Holdings Pte Ltd", { primarySsicCode: "62011", ownerUserId: "", capAmount: "5000.00", capShares: "50", shareCapitalId: "" }))).rejects.toThrow("NEXT_REDIRECT");
    const row = await db.company.findFirstOrThrow({ where: { id: companyId } });
    expect(row.ownerUserId).toBe(editorUserId);
    const kept = await db.shareCapital.findMany({ where: { companyId } });
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ id: line.id, numberOfShares: 100000n, totalValueCents: 10000000n });
    const actions = (await db.auditLog.findMany({ where: { workspaceId: editor.workspaceId, resourceId: companyId }, select: { action: true } })).map((a) => a.action);
    expect(actions).toHaveLength(auditBefore + 1);
    expect(actions.filter((a) => /OWNER|CAPITAL/.test(a))).toEqual([]);
  });

  it("saves the secondary SSIC and keeps a primary code that is not in the SSIC list", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const posted = form("Kopi Lane Holdings Pte Ltd", {
      primarySsicCode: "62011",
      primarySsicDescription: "ZZ UX TEST primary",
      secondarySsicCode: "47111",
      secondarySsicDescription: "ZZ UX TEST secondary",
    });
    await expect(updateCompanyAction(none, posted)).rejects.toThrow("NEXT_REDIRECT");
    expect(await db.company.findFirstOrThrow({ where: { id: companyId } })).toMatchObject({
      primarySsicCode: "62011",
      primarySsicDescription: "ZZ UX TEST primary",
      secondarySsicCode: "47111",
      secondarySsicDescription: "ZZ UX TEST secondary",
    });
  });

  it("fixes a typo in the name through the Name field: one profile update, no former name", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    await expect(updateCompanyAction(none, form("Kopi Lane Holdings Pte. Ltd. (fixed)"))).rejects.toThrow("NEXT_REDIRECT");
    expect((await db.company.findFirstOrThrow({ where: { id: companyId } })).name).toBe("Kopi Lane Holdings Pte. Ltd. (fixed)");
    expect(await db.companyFormerName.count({ where: { companyId } })).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: editor.workspaceId, resourceId: companyId, action: "COMPANY_NAME_CHANGED" } })).toBe(0);
  });

  it("writes the first financial period only when the typed year changed", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    await db.company.update({ where: { id: companyId }, data: { incorporationDate: new Date("2020-07-01T00:00:00Z"), financialYearEndDay: 31, financialYearEndMonth: 12 } });
    const same = form("Kopi Lane Holdings Pte Ltd", { incorporationDate: "2020-07-01", fye: "12-31", firstFyeYear: "2020", firstFyeYearOriginal: "2020" });
    await expect(updateCompanyAction(none, same)).rejects.toThrow("NEXT_REDIRECT");
    expect(await db.companyFinancialPeriod.count({ where: { companyId } })).toBe(0);
    const changed = form("Kopi Lane Holdings Pte Ltd", { incorporationDate: "2020-07-01", fye: "12-31", firstFyeYear: "2021", firstFyeYearOriginal: "2020" });
    await expect(updateCompanyAction(none, changed)).rejects.toThrow("NEXT_REDIRECT");
    const period = await db.companyFinancialPeriod.findFirstOrThrow({ where: { companyId } });
    expect(period.periodEnd.toISOString().slice(0, 10)).toBe("2021-12-31");
  });
});
