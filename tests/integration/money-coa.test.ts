import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { createAccount } from "@/server/coa/create-account";
import { createMapping } from "@/server/coa/create-mapping";
import { deleteAccount } from "@/server/coa/delete-account";
import { deleteMapping } from "@/server/coa/delete-mapping";
import { listAccounts } from "@/server/coa/list-accounts";
import { listMappings } from "@/server/coa/list-mappings";
import { updateAccount } from "@/server/coa/update-account";
import { updateMapping } from "@/server/coa/update-mapping";
import { seedSystemAccounts } from "../../prisma/seed-data/money/seed-system-accounts";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const COA_GRANTS: [string, PermissionAction][] = [
  ["coa", "READ"],
  ["coa", "CREATE"],
  ["coa", "UPDATE"],
  ["coa", "DELETE"],
];

const created: string[] = [];

async function tenant(label: string, grants: [string, PermissionAction][] = COA_GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { workspaceId: ws.id, ctx: personCtx(user.id, ws.id, role.id) };
}

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

describe("chart of accounts", () => {
  it("seeds the standard chart once and keeps system accounts in place", async () => {
    const { workspaceId, ctx } = await tenant("coa-seed");
    await seedSystemAccounts(db, workspaceId);
    await seedSystemAccounts(db, workspaceId);
    const accounts = await listAccounts(ctx);
    expect(accounts.filter((a) => a.code === "1010")).toHaveLength(1);
    const cash = accounts.find((a) => a.code === "1010");
    expect(cash).toMatchObject({ isSystem: true, accountType: "ASSET" });
    expect(accounts.find((a) => a.code === "1010")?.parentId).toBe(accounts.find((a) => a.code === "1000")?.id);
  });

  it("nests an account under a parent of the same type and refuses another type", async () => {
    const { ctx } = await tenant("coa-parent");
    const parent = await createAccount(ctx, { code: "7000", name: "Other", accountType: "EXPENSE", isHeader: true });
    const child = await createAccount(ctx, { code: "7010", name: "Courier", accountType: "EXPENSE", parentId: parent.id });
    expect(child.parentId).toBe(parent.id);
    await expect(createAccount(ctx, { code: "7100", name: "Wrong type", accountType: "REVENUE", parentId: parent.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("keeps each account code unique across the whole chart, for every scope and on rename", async () => {
    const { workspaceId, ctx } = await tenant("coa-code");
    await createAccount(ctx, { code: "8000", name: "Workspace account", accountType: "ASSET" });
    await expect(createAccount(ctx, { code: "8000", name: "Again", accountType: "ASSET" })).rejects.toBeInstanceOf(ConflictError);
    const company = await db.company.create({ data: { workspaceId, uen: "201900001A", name: "Harbourline Logistics Pte. Ltd." } });
    // The same code is refused for a single-company account too, with the message on the code field.
    await expect(createAccount(ctx, { code: "8000", name: "Company account", accountType: "ASSET", companyId: company.id })).rejects.toMatchObject({ fieldErrors: { code: [expect.stringContaining("code")] } });
    const own = await createAccount(ctx, { code: "8001", name: "Company account", accountType: "ASSET", companyId: company.id });
    await expect(createAccount(ctx, { code: "8001", name: "Top level copy", accountType: "ASSET" })).rejects.toBeInstanceOf(ConflictError);
    await expect(updateAccount(ctx, { accountId: own.id, code: "8000" })).rejects.toBeInstanceOf(ConflictError);
    const kept = await updateAccount(ctx, { accountId: own.id, name: "Renamed company account" });
    expect(kept.code).toBe("8001");
  });

  it("keeps system accounts' code, type and parent fixed, and refuses cycles", async () => {
    const { workspaceId, ctx } = await tenant("coa-update");
    await seedSystemAccounts(db, workspaceId);
    const accounts = await listAccounts(ctx);
    const cash = accounts.find((a) => a.code === "1010")!;
    const current = accounts.find((a) => a.code === "1000")!;
    await expect(updateAccount(ctx, { accountId: cash.id, code: "1011" })).rejects.toBeInstanceOf(ValidationError);
    await expect(updateAccount(ctx, { accountId: cash.id, parentId: null })).rejects.toBeInstanceOf(ValidationError);
    const renamed = await updateAccount(ctx, { accountId: cash.id, name: "Cash at bank (DBS)" });
    expect(renamed.name).toBe("Cash at bank (DBS)");
    await expect(updateAccount(ctx, { accountId: current.id, parentId: cash.id })).rejects.toBeInstanceOf(ValidationError);
  });

  it("soft-deletes a leaf account, refuses system accounts and parents with children", async () => {
    const { workspaceId, ctx } = await tenant("coa-delete");
    await seedSystemAccounts(db, workspaceId);
    const parent = await createAccount(ctx, { code: "9000", name: "Parent", accountType: "ASSET", isHeader: true });
    const leaf = await createAccount(ctx, { code: "9010", name: "Leaf", accountType: "ASSET", parentId: parent.id });
    await expect(deleteAccount(ctx, { accountId: parent.id })).rejects.toBeInstanceOf(ValidationError);
    const accounts = await listAccounts(ctx);
    await expect(deleteAccount(ctx, { accountId: accounts.find((a) => a.code === "1010")!.id })).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteAccount(ctx, { accountId: leaf.id })).resolves.toEqual({ id: leaf.id });
    expect((await listAccounts(ctx)).some((a) => a.id === leaf.id)).toBe(false);
    await expect(deleteAccount(ctx, { accountId: leaf.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("maps an account to an accounting system once per company and provider", async () => {
    const { workspaceId, ctx } = await tenant("coa-map");
    const company = await db.company.create({ data: { workspaceId, uen: "201900002B", name: "Kopi Lane Holdings Pte. Ltd." } });
    const account = await createAccount(ctx, { code: "1900", name: "Bank (mapped)", accountType: "ASSET" });
    const mapping = await createMapping(ctx, { accountId: account.id, companyId: company.id, provider: "XERO", externalCode: "090" });
    await expect(createMapping(ctx, { accountId: account.id, companyId: company.id, provider: "XERO", externalCode: "091" })).rejects.toBeInstanceOf(ConflictError);
    const changed = await updateMapping(ctx, { mappingId: mapping.id, externalCode: "091", externalName: "Operating account" });
    expect(changed).toMatchObject({ externalCode: "091", externalName: "Operating account" });
    expect((await listMappings(ctx)).mappings.map((m) => m.id)).toContain(mapping.id);
    // The code in the accounting system is required, on create and on change.
    await expect(createMapping(ctx, { accountId: account.id, companyId: company.id, provider: "MYOB", externalCode: "  " })).rejects.toBeInstanceOf(ValidationError);
    await expect(createMapping(ctx, { accountId: account.id, companyId: company.id, provider: "MYOB", externalCode: null })).rejects.toBeInstanceOf(ValidationError);
    await expect(updateMapping(ctx, { mappingId: mapping.id, externalCode: "" })).rejects.toBeInstanceOf(ValidationError);
    await expect(deleteMapping(ctx, { mappingId: mapping.id })).resolves.toEqual({ id: mapping.id });
  });

  it("refuses agents and people without the grant", async () => {
    const { ctx } = await tenant("coa-perm");
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "score" };
    await expect(createAccount(agentCtx, { code: "5000", name: "Agent", accountType: "ASSET" })).rejects.toBeInstanceOf(PermissionError);
    const none = await tenant("coa-none", []);
    await expect(listAccounts(none.ctx)).rejects.toBeInstanceOf(PermissionError);
  });
});
