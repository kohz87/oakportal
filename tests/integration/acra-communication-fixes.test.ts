import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { findClientCompanyIds } from "@/server/acra/find-client-company-ids";
import { listCommunications } from "@/server/communication/list-communications";
import { createCompany } from "@/server/companies/create-company";
import { logCommunication } from "@/server/communication/log-communication";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

async function setup(label: string, grants: Parameters<typeof makeRole>[1]) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const kopi = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  const harbour = await db.company.create({ data: { workspaceId: ws.id, uen: "201604421M", name: "Harbourline Logistics Pte. Ltd." } });
  return { ws, ctx: personCtx(user.id, ws.id, role.id), kopi, harbour };
}

describe("findClientCompanyIds", () => {
  it("maps UENs that belong to live companies and ignores deleted ones", async () => {
    const { ctx, kopi, harbour } = await setup("acra-clients", [["companies", "READ"], ["acra", "READ"]]);
    await db.company.update({ where: { id: harbour.id }, data: { deletedAt: new Date() } });
    const found = await findClientCompanyIds(ctx, ["201812345K", "201604421M", "202011987D"]);
    expect([...found.entries()]).toEqual([["201812345K", kopi.id]]);
  });

  // Regression: a company stored with other capitals or spaces showed as not a client, and "Add as prospect" made a second one.
  it("matches a UEN stored with other capitals or spaces, and Add as prospect makes no second company", async () => {
    const { ws, ctx } = await setup("acra-clients-spelling", [["companies", "READ"], ["companies", "CREATE"], ["acra", "READ"]]);
    const stored = await db.company.create({ data: { workspaceId: ws.id, uen: " 2020 11987d ", name: "ZZ UX TEST Spaced Pte. Ltd." } });
    expect([...(await findClientCompanyIds(ctx, ["202011987D"])).entries()]).toEqual([["202011987D", stored.id]]);
    // Other capitals alone, with no space: the database search itself has to be case-blind.
    const small = await db.company.create({ data: { workspaceId: ws.id, uen: "201604499m", name: "ZZ UX TEST Small Pte. Ltd." } });
    expect([...(await findClientCompanyIds(ctx, ["201604499M"])).entries()]).toEqual([["201604499M", small.id]]);
    await expect(createCompany(ctx, { uen: "202011987D", name: "ZZ UX TEST Second Pte. Ltd." })).rejects.toThrow("already exists");
    await db.company.update({ where: { id: stored.id }, data: { deletedAt: new Date() } });
    await expect(createCompany(ctx, { uen: "202011987D", name: "ZZ UX TEST Second Pte. Ltd." })).rejects.toThrow("already exists");
    expect(await db.company.count({ where: { workspaceId: ws.id, name: "ZZ UX TEST Second Pte. Ltd." } })).toBe(0);
  });

  it("returns nothing without companies:read", async () => {
    const { ctx } = await setup("acra-clients-denied", [["acra", "READ"]]);
    expect((await findClientCompanyIds(ctx, ["201812345K"])).size).toBe(0);
  });
});

describe("listCommunications and deleted companies", () => {
  it("leaves out communications of soft-deleted companies", async () => {
    const { ctx, kopi, harbour } = await setup("comm-deleted", [["communication", "CREATE"], ["communication", "READ"]]);
    await logCommunication(ctx, { companyId: kopi.id, channel: "NOTE", direction: "OUTBOUND", body: "Kept note" });
    await logCommunication(ctx, { companyId: harbour.id, channel: "NOTE", direction: "OUTBOUND", body: "Hidden note" });
    await db.company.update({ where: { id: harbour.id }, data: { deletedAt: new Date() } });
    const rows = await listCommunications(ctx, {});
    expect(rows.map((row) => row.body)).toEqual(["Kept note"]);
  });
});
