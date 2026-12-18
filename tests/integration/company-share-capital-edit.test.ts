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

// The share capital card's per-line Edit: updateShareCapitalAction saves one line by id (its class, currency and flags kept), or adds the
// first line of a company without any.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { updateShareCapitalAction } from "@/app/(staff)/companies/[id]/actions/update-share-capital-action";

const workspaces: string[] = [];
let editor: Ctx;
let viewer: Ctx;
let companyId: string;
let ownerUserId: string;
let lineId: string;
let workspaceId: string;
let unique = 0;

// A made-up company with the given lines.
async function companyWith(lines: { shareClass: string; currency?: string; shares: bigint; cents: bigint; isPaidUp?: boolean; isTreasury?: boolean }[]) {
  unique += 1;
  const company = await db.company.create({
    data: { workspaceId, uen: "2018" + String(unique).padStart(5, "0") + "K", name: "ZZ UX TEST Lines " + unique + " Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE", ownerUserId },
  });
  const ids: string[] = [];
  for (const line of lines) {
    const row = await db.shareCapital.create({
      data: { workspaceId, companyId: company.id, shareClass: line.shareClass, currency: line.currency ?? "SGD", numberOfShares: line.shares, totalValueCents: line.cents, isPaidUp: line.isPaidUp ?? true, isTreasury: line.isTreasury ?? false },
    });
    ids.push(row.id);
  }
  return { companyId: company.id, ids };
}

function lineForm(companyId: string, shareCapitalId: string, capAmount: string, capShares: string): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ companyId, shareCapitalId, capAmount, capShares })) data.set(key, value);
  return data;
}

async function auditCount(id: string) {
  return db.auditLog.count({ where: { workspaceId, resourceId: id, action: "SHARE_CAPITAL_SAVED" } });
}

function form(extra: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ companyId, shareCapitalId: lineId, ...extra })) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("share-capital-edit");
  workspaces.push(ws.id);
  workspaceId = ws.id;
  const editorRole = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const viewerRole = await makeRole(ws.id, [["companies", "READ"]]);
  const editorUser = await makeUser({ name: "ZZ UX TEST Editor" });
  const viewerUser = await makeUser({ name: "ZZ UX TEST Viewer" });
  await makeMembership(editorUser.id, ws.id, editorRole.id);
  await makeMembership(viewerUser.id, ws.id, viewerRole.id);
  ownerUserId = editorUser.id;
  editor = personCtx(editorUser.id, ws.id, editorRole.id);
  viewer = personCtx(viewerUser.id, ws.id, viewerRole.id);
  const company = await db.company.create({
    data: { workspaceId: ws.id, uen: "201812399K", name: "ZZ UX TEST Capital Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE", primarySsicCode: "62011", ownerUserId },
  });
  companyId = company.id;
  const line = await db.shareCapital.create({
    data: { workspaceId: ws.id, companyId, numberOfShares: 100000n, totalValueCents: 10000000n, isPaidUp: true },
  });
  lineId = line.id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("updateShareCapitalAction", () => {
  it("refuses a person without companies:update and changes nothing", async () => {
    mocks.requireCtx.mockResolvedValue(viewer);
    const state = await updateShareCapitalAction(null, form({ capAmount: "1.00", capShares: "1" }));
    expect(state.ok).toBe(false);
    expect((await db.shareCapital.findFirstOrThrow({ where: { id: lineId } })).totalValueCents).toBe(10000000n);
  });

  it("needs both the amount and the shares", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    expect((await updateShareCapitalAction(null, form({ capAmount: "", capShares: "" }))).ok).toBe(false);
    const half = await updateShareCapitalAction(null, form({ capAmount: "500.00", capShares: "" }));
    expect(half.ok).toBe(false);
    expect((await db.shareCapital.findFirstOrThrow({ where: { id: lineId } })).totalValueCents).toBe(10000000n);
  });

  it("changes the capital and leaves the owner, name and SSIC alone, with an audit entry", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const state = await updateShareCapitalAction(null, form({ capAmount: "1,250.50", capShares: "2,500" }));
    expect(state).toEqual({ ok: true });
    const lines = await db.shareCapital.findMany({ where: { companyId } });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ id: lineId, numberOfShares: 2500n, totalValueCents: 125050n, isPaidUp: true });
    const company = await db.company.findFirstOrThrow({ where: { id: companyId } });
    expect(company).toMatchObject({ ownerUserId, name: "ZZ UX TEST Capital Pte. Ltd.", primarySsicCode: "62011", paidUpCapitalCents: 125050n });
    const actions = (await db.auditLog.findMany({ where: { workspaceId: editor.workspaceId, resourceId: companyId }, select: { action: true } })).map((a) => a.action);
    expect(actions).toContain("SHARE_CAPITAL_SAVED");
    expect(actions).not.toContain("COMPANY_UPDATED");
  });
});

describe("updateShareCapitalAction, line by line", () => {
  it("edits the only line of a PREFERENCE-only company in place: no new line, class kept", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const { companyId: id, ids } = await companyWith([{ shareClass: "PREFERENCE", shares: 50000n, cents: 5000000n }]);
    expect((await updateShareCapitalAction(null, lineForm(id, ids[0], "60000.00", "60000"))).ok).toBe(true);
    const lines = await db.shareCapital.findMany({ where: { companyId: id } });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ id: ids[0], shareClass: "PREFERENCE", numberOfShares: 60000n, totalValueCents: 6000000n });
    expect((await db.company.findFirstOrThrow({ where: { id } })).paidUpCapitalCents).toBe(6000000n);
  });

  it("saves a USD line unchanged without a write or an audit entry, and keeps USD when changed", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const { companyId: id, ids } = await companyWith([{ shareClass: "ORDINARY", currency: "USD", shares: 1000n, cents: 250000n }]);
    expect((await updateShareCapitalAction(null, lineForm(id, ids[0], "2500.00", "1,000"))).ok).toBe(true);
    expect(await auditCount(id)).toBe(0);
    expect((await db.shareCapital.findFirstOrThrow({ where: { id: ids[0] } })).currency).toBe("USD");
    expect((await updateShareCapitalAction(null, lineForm(id, ids[0], "3000.00", "1000"))).ok).toBe(true);
    expect(await db.shareCapital.findFirstOrThrow({ where: { id: ids[0] } })).toMatchObject({ currency: "USD", totalValueCents: 300000n });
    expect(await auditCount(id)).toBe(1);
    expect((await db.company.findFirstOrThrow({ where: { id } })).paidUpCapitalCurrency).toBe("USD");
  });

  it("edits two classes separately and the company total follows the sum of the paid-up lines", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const { companyId: id, ids } = await companyWith([
      { shareClass: "ORDINARY", shares: 100000n, cents: 10000000n },
      { shareClass: "PREFERENCE", shares: 50000n, cents: 5000000n },
      { shareClass: "ORDINARY", shares: 10n, cents: 1000n, isTreasury: true },
    ]);
    expect((await updateShareCapitalAction(null, lineForm(id, ids[0], "120000.00", "120000"))).ok).toBe(true);
    expect((await db.company.findFirstOrThrow({ where: { id } })).paidUpCapitalCents).toBe(17000000n);
    expect((await updateShareCapitalAction(null, lineForm(id, ids[1], "40000.00", "40000"))).ok).toBe(true);
    const lines = await db.shareCapital.findMany({ where: { companyId: id }, orderBy: { createdAt: "asc" } });
    expect(lines.map((line) => [line.shareClass, line.numberOfShares, line.totalValueCents, line.isTreasury])).toEqual([
      ["ORDINARY", 120000n, 12000000n, false],
      ["PREFERENCE", 40000n, 4000000n, false],
      ["ORDINARY", 10n, 1000n, true],
    ]);
    expect((await db.company.findFirstOrThrow({ where: { id } })).paidUpCapitalCents).toBe(16000000n);
  });

  it("adds one SGD ordinary paid-up line to a company with none, and refuses a second add", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const { companyId: id } = await companyWith([]);
    expect((await updateShareCapitalAction(null, lineForm(id, "", "1000.00", "1000"))).ok).toBe(true);
    const lines = await db.shareCapital.findMany({ where: { companyId: id } });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ shareClass: "ORDINARY", currency: "SGD", isPaidUp: true, totalValueCents: 100000n });
    expect((await updateShareCapitalAction(null, lineForm(id, "", "1000.00", "1000"))).ok).toBe(false);
    expect(await db.shareCapital.count({ where: { companyId: id } })).toBe(1);
  });

  it("refuses a line id that belongs to another company", async () => {
    mocks.requireCtx.mockResolvedValue(editor);
    const other = await companyWith([{ shareClass: "ORDINARY", shares: 1n, cents: 100n }]);
    const state = await updateShareCapitalAction(null, lineForm(companyId, other.ids[0], "5.00", "5"));
    expect(state.ok).toBe(false);
    expect((await db.shareCapital.findFirstOrThrow({ where: { id: other.ids[0] } })).totalValueCents).toBe(100n);
  });
});
