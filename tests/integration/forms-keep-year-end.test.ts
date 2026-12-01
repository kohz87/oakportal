import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The edit-company form must never lose the financial year end. A failed save hands back everything typed (including
// the year end), a failed save changes nothing, and a form that sends no year end field at all leaves the saved one alone.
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
let companyId: string;
const none = {} as never;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  const base: Record<string, string> = { companyId, name: "Year End Test Pte. Ltd.", uen: "201812399K", entityType: "PRIVATE_LIMITED", status: "LIVE", ownerUserId: "", addrPostalCode: "", addrStreetName: "", capShares: "", capAmount: "" };
  for (const [key, value] of Object.entries({ ...base, ...fields })) data.set(key, value);
  return data;
}

async function storedYearEnd() {
  const row = await db.company.findFirstOrThrow({ where: { id: companyId } });
  return [row.financialYearEndMonth, row.financialYearEndDay];
}

beforeAll(async () => {
  const ws = await makeWorkspace("form-year-end");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"]]);
  const user = await makeUser({ name: "Priya Menon" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx: Ctx = personCtx(user.id, ws.id, role.id);
  mocks.requireCtx.mockResolvedValue(ctx);
  const company = await db.company.create({
    data: { workspaceId: ws.id, uen: "201812399K", name: "Year End Test Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE", financialYearEndMonth: 3, financialYearEndDay: 31 },
  });
  companyId = company.id;
});

// Every test starts from its own known state: the saved year end is 31 March and the name is the original.
beforeEach(async () => {
  await db.company.update({ where: { id: companyId }, data: { name: "Year End Test Pte. Ltd.", financialYearEndMonth: 3, financialYearEndDay: 31 } });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("edit company keeps the financial year end", () => {
  it("a failed save returns the typed year end and changes nothing", async () => {
    const state = await updateCompanyAction(none, form({ fye: "6-30", fyeChange: "changed", addrPostalCode: "99", addrStreetName: "Kopi Lane" }));
    expect(state.ok).toBe(false);
    expect(state.fieldErrors?.["registeredAddress.postalCode"]).toBeTruthy();
    expect(state.values).toMatchObject({ fye: "6-30", fyeChange: "changed", addrPostalCode: "99" });
    expect(state.attempt).toBe(1);
    expect(await storedYearEnd()).toEqual([3, 31]);
  });

  it("saving again with the returned values and the error fixed keeps the year end that was typed", async () => {
    const failed = await updateCompanyAction(none, form({ fye: "6-30", fyeChange: "changed", addrPostalCode: "99", addrStreetName: "Kopi Lane" }));
    const resent = { ...failed.values, addrPostalCode: "049712" };
    await expect(updateCompanyAction(none, form(resent))).rejects.toThrow("NEXT_REDIRECT");
    expect(await storedYearEnd()).toEqual([6, 30]);
  });

  it("a form that sends no year end field leaves the saved year end alone", async () => {
    await expect(updateCompanyAction(none, form({ name: "Year End Test Renamed Pte. Ltd." }))).rejects.toThrow("NEXT_REDIRECT");
    expect(await storedYearEnd()).toEqual([3, 31]);
  });

  it("a value that is not a real day and month is refused and the saved year end stays", async () => {
    const state = await updateCompanyAction(none, form({ fye: "13-40" }));
    expect(state.ok).toBe(false);
    expect(state.fieldErrors?.financialYearEndDay).toBeTruthy();
    expect(await storedYearEnd()).toEqual([3, 31]);
  });

  it("Not set without a reason is refused, the typed values come back and the year end stays", async () => {
    const state = await updateCompanyAction(none, form({ fye: "", name: "Year End Typed Name Pte. Ltd." }));
    expect(state.ok).toBe(false);
    expect(state.fieldErrors?.fyeClearReason).toBeTruthy();
    expect(state.values).toMatchObject({ fye: "", name: "Year End Typed Name Pte. Ltd." });
    expect(await storedYearEnd()).toEqual([3, 31]);
  });

  it("Not set with a reason clears it", async () => {
    await expect(updateCompanyAction(none, form({ fye: "", fyeClearReason: "Company is changing its accounting period" }))).rejects.toThrow("NEXT_REDIRECT");
    expect(await storedYearEnd()).toEqual([null, null]);
  });
});
