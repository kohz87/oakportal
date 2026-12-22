import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { listDirectorFees } from "@/server/companies/list-director-fees";
import { saveDirectorFees } from "@/server/companies/save-director-fees";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { removeDirectorFeesAction } from "@/app/(staff)/companies/[id]/actions/remove-director-fees-action";
import { saveDirectorFeesAction } from "@/app/(staff)/companies/[id]/actions/save-director-fees-action";

const workspaces: string[] = [];
async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const user = await makeUser({ name: "ZZ UX TEST Editor" });
  const edit = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const view = await makeRole(ws.id, [["companies", "READ"]]);
  await makeMembership(user.id, ws.id, edit.id);
  const viewer = await makeUser({ name: "ZZ UX TEST Viewer" });
  await makeMembership(viewer.id, ws.id, view.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812399K", name: "ZZ UX TEST Fees Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE" } });
  return { workspaceId: ws.id, companyId: company.id, editor: personCtx(user.id, ws.id, edit.id), viewer: personCtx(viewer.id, ws.id, view.id) };
}
let t: Awaited<ReturnType<typeof tenant>>;
let other: Awaited<ReturnType<typeof tenant>>;
const as = (ctx: Ctx) => mocks.requireCtx.mockResolvedValue(ctx);
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ companyId: t.companyId, currency: "SGD", ...values })) data.set(key, value);
  return data;
};
const save = (values: Record<string, string>) => saveDirectorFeesAction(null, form(values));
const entries = () => db.auditLog.findMany({ where: { workspaceId: t.workspaceId, action: { startsWith: "DIRECTORS_FEES_" } }, orderBy: { at: "asc" } });

beforeAll(async () => {
  [t, other] = [await tenant("director-fees"), await tenant("director-fees-other")];
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("directors' fees on the company profile", () => {
  it("adds, changes and removes one total per year; the history names the year and never the amount", async () => {
    as(t.editor);
    expect(await save({ financialYearEnd: "2025-12-31", amount: "24,680.50" })).toEqual({ ok: true });
    expect(await save({ financialYearEnd: "2024-12-31", amount: "13579", currency: "USD" })).toEqual({ ok: true });
    const rows = await listDirectorFees(t.viewer, t.companyId);
    expect(rows.map(({ financialYearEnd, amountCents, currency }) => [financialYearEnd, amountCents, currency])).toEqual([["2025-12-31", "2468050", "SGD"], ["2024-12-31", "1357900", "USD"]]);

    const feesId = rows[0]!.id;
    expect(await save({ feesId, financialYearEnd: "2025-12-31", amount: "98765" })).toEqual({ ok: true });
    // Saving the same again writes nothing.
    expect(await save({ feesId, financialYearEnd: "2025-12-31", amount: "98765.00" })).toEqual({ ok: true });
    expect(await removeDirectorFeesAction(null, form({ feesId: rows[1]!.id }))).toEqual({ ok: true });
    expect((await listDirectorFees(t.viewer, t.companyId)).map((row) => row.amountCents)).toEqual(["9876500"]);

    const audit = await entries();
    expect(audit.map((entry) => entry.summary)).toEqual([
      "Added the directors' fees for the year ended 31 Dec 2025",
      "Added the directors' fees for the year ended 31 Dec 2024",
      "Changed the directors' fees for the year ended 31 Dec 2025",
      "Removed the directors' fees for the year ended 31 Dec 2024",
    ]);
    const written = JSON.stringify(audit.map(({ summary, before, after }) => ({ summary, before, after })));
    for (const digits of ["24680", "24,680", "2468050", "13579", "13,579", "98765", "98,765"]) expect(written).not.toContain(digits);
  });

  it("refuses a second total for a year, and wrong input, beside the field", async () => {
    as(t.editor);
    expect(await save({ financialYearEnd: "2025-12-31", amount: "1" })).toMatchObject({ ok: false, fieldErrors: { financialYearEnd: [expect.stringContaining("already has")] } });
    expect(await save({ financialYearEnd: "", amount: "1" })).toMatchObject({ ok: false, fieldErrors: { financialYearEnd: expect.anything() } });
    expect(await save({ financialYearEnd: "2023-12-31", amount: "" })).toMatchObject({ ok: false, fieldErrors: { amountCents: ["Enter the total fees for the year."] } });
    expect(await save({ financialYearEnd: "2023-12-31", amount: "abc" })).toMatchObject({ ok: false, fieldErrors: { amountCents: expect.anything() } });
    expect(await save({ financialYearEnd: "2023-12-31", amount: "99999999999999" })).toMatchObject({ ok: false, fieldErrors: { amountCents: ["Enter a smaller amount."] } });
    expect(await save({ financialYearEnd: "2023-12-31", amount: "1", currency: "12$" })).toMatchObject({ ok: false, fieldErrors: { currency: expect.anything() } });
  });

  it("refuses a person who may only read, an agent, and another workspace, and changes nothing", async () => {
    const before = await listDirectorFees(t.viewer, t.companyId);
    const input = { companyId: t.companyId, financialYearEnd: "2022-12-31", amountCents: "100", currency: "SGD" };
    await expect(saveDirectorFees(t.viewer, input)).rejects.toThrow();
    await expect(saveDirectorFees({ ...t.editor, actor: "agent" }, input)).rejects.toThrow("Agents cannot");
    await expect(saveDirectorFees(other.editor, input)).rejects.toThrow("Company not found.");
    as(other.editor);
    expect(await removeDirectorFeesAction(null, form({ feesId: before[0]!.id }))).toMatchObject({ ok: false });
    expect(await listDirectorFees(other.viewer, t.companyId)).toEqual([]);
    expect(await listDirectorFees(t.viewer, t.companyId)).toEqual(before);
  });
});
