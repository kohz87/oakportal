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

// Success feedback: a save that opens another page leaves a short message for it (the flash cookie), and a save that adds
// a row hands back the new row's id so the list can scroll to it.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn(), setCookie: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: mocks.setCookie }) }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("NEXT_REDIRECT " + url);
  },
  unstable_rethrow: () => {},
}));

import { addOfficerAction } from "@/app/(staff)/companies/[id]/actions/add-officer-action";
import { addShareholderAction } from "@/app/(staff)/companies/[id]/actions/add-shareholder-action";
import { updateCompanyAction } from "@/app/(staff)/companies/actions/update-company-action";
import { createAccountAction } from "@/app/(staff)/money/coa/actions/create-account-action";

const workspaces: string[] = [];
let editor: Ctx;
let companyId: string;
const none = {} as never;

function data(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return form;
}

beforeAll(async () => {
  const ws = await makeWorkspace("flash-ids");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, [["companies", "READ"], ["companies", "UPDATE"], ["companies", "CREATE"], ["coa", "CREATE"], ["coa", "READ"]]);
  const user = await makeUser({ name: "Priya Raman" });
  await makeMembership(user.id, ws.id, role.id);
  editor = personCtx(user.id, ws.id, role.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201912345K", name: "Lantern Row Holdings Pte. Ltd.", entityType: "PRIVATE_LIMITED", status: "LIVE" } });
  companyId = company.id;
});

beforeEach(() => {
  mocks.setCookie.mockReset();
  mocks.requireCtx.mockResolvedValue(editor);
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("saves that open another page", () => {
  it("leave a flash message before redirecting", async () => {
    const form = data({ companyId, name: "Lantern Row Holdings Pte Ltd", uen: "201912345K", entityType: "PRIVATE_LIMITED", status: "LIVE", fye: "", ownerUserId: "", addrPostalCode: "", addrStreetName: "", capShares: "", capAmount: "" });
    await expect(updateCompanyAction(none, form)).rejects.toThrow("NEXT_REDIRECT /companies/" + companyId);
    expect(mocks.setCookie).toHaveBeenCalledWith("op_flash", "company-saved", expect.objectContaining({ path: "/", maxAge: 60 }));
  });
});

describe("saves that add a row return its id", () => {
  it("an officer", async () => {
    const result = await addOfficerAction(none, data({ companyId, name: "Devi Krishnan", role: "DIRECTOR" }));
    expect(result.ok).toBe(true);
    const id = result.ok ? (result as { id: string }).id : "";
    expect(id).not.toBe("");
    expect(await db.companyOfficer.findFirst({ where: { id, companyId } })).not.toBeNull();
  });
  it("a shareholder", async () => {
    const result = await addShareholderAction(none, data({ companyId, name: "Ahmad Faizal", shareholderType: "INDIVIDUAL", numberOfShares: "100", percentageHeld: "10" }));
    expect(result.ok).toBe(true);
    const id = result.ok ? (result as { id: string }).id : "";
    expect(id).not.toBe("");
    expect(await db.companyShareholder.findFirst({ where: { id, companyId } })).not.toBeNull();
  });
  it("an account", async () => {
    const result = await createAccountAction(none, data({ code: "9100", name: "Sundry income", accountType: "REVENUE" }));
    expect(result.ok).toBe(true);
    const id = result.ok ? (result as { id: string }).id : "";
    expect(id).not.toBe("");
    expect(await db.chartOfAccount.findFirst({ where: { id } })).not.toBeNull();
  });
});
