import "./load-test-env";
import { applied } from "./helpers/applied";
import { describe, expect, it } from "vitest";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getAcraSyncState } from "@/server/acra/get-acra-sync-state";
import { ACRA_PAGE_SIZE, searchAcraEntities } from "@/server/acra/search-acra-entities";
import { listAuditForCompany } from "@/server/audit-history/list-audit-for-company";
import { listAuditForResource } from "@/server/audit-history/list-audit-for-resource";
import { listCommunications } from "@/server/communication/list-communications";
import { logCommunication } from "@/server/communication/log-communication";
import { listSharedAddresses } from "@/server/relationships/list-shared-addresses";
import { listSharedPeople } from "@/server/relationships/list-shared-people";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

type Grant = Parameters<typeof makeRole>[1];

// Two companies, one shared contact, one shared address. Role grants are per test.
async function setup(label: string, grants: Grant = []) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const bare = await makeRole(ws.id, []);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const kopi = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  const harbour = await db.company.create({ data: { workspaceId: ws.id, uen: "201604421M", name: "Harbourline Logistics Pte. Ltd." } });
  const solo = await db.company.create({ data: { workspaceId: ws.id, uen: "201955512R", name: "Saffron & Sage F&B Pte. Ltd." } });
  const person = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Lim Wei Jie", contactType: "INDIVIDUAL" } });
  const other = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Priya Raman", contactType: "INDIVIDUAL" } });
  for (const [companyId, contactId] of [[kopi.id, person.id], [harbour.id, person.id], [solo.id, other.id]] as const) {
    await db.companyContact.create({ data: { workspaceId: ws.id, companyId, contactId, relationship: "Director" } });
  }
  const address = "18 Boon Lay Way, #04-112, Singapore 609966";
  await db.companyAddress.create({ data: { workspaceId: ws.id, companyId: kopi.id, addressType: "REGISTERED_OFFICE", streetName: "Kopi Lane Road", postalCode: "428812", fullAddress: "12 Kopi Lane Road" } });
  await db.companyAddress.create({ data: { workspaceId: ws.id, companyId: harbour.id, addressType: "REGISTERED_OFFICE", streetName: "Boon Lay Way", postalCode: "609966", fullAddress: address } });
  await db.companyAddress.create({ data: { workspaceId: ws.id, companyId: solo.id, addressType: "REGISTERED_OFFICE", streetName: "Boon Lay Way", postalCode: "609966", fullAddress: address.toUpperCase() } });
  return { ws, ctx: personCtx(user.id, ws.id, role.id), bareCtx: personCtx(user.id, ws.id, bare.id), kopi, harbour, solo, person, other };
}

describe("communication", () => {
  it("logs a communication, lists it with filters, and writes an audit entry", async () => {
    const { ctx, kopi, harbour } = await setup("comm", [["communication", "CREATE"], ["communication", "READ"]]);
    const row = applied(await logCommunication(ctx, { companyId: kopi.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "Reminder sent", toEmails: ["ahmad@kopilane.example"], sentAt: new Date("2026-11-20T02:00:00Z") }));
    await logCommunication(ctx, { companyId: harbour.id, channel: "SMS_CHANNEL", direction: "INBOUND", body: "Call back please" });
    expect(row).toMatchObject({ companyId: kopi.id });
    const byCompany = await listCommunications(ctx, { companyId: kopi.id });
    expect(byCompany.map((r) => r.id)).toEqual([row.id]);
    expect(await listCommunications(ctx, { channel: "SMS_CHANNEL" })).toHaveLength(1);
    expect(await listCommunications(ctx, { direction: "INBOUND" })).toHaveLength(1);
    expect(await listCommunications(ctx, { from: new Date("2026-11-19T00:00:00Z"), to: new Date("2026-11-21T00:00:00Z") })).toHaveLength(1);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId, action: "COMMUNICATION_LOGGED", resourceId: row.id } });
    expect(audit.summary).toBe("Logged outbound email for Kopi Lane Holdings Pte. Ltd.");
  });

  it("accepts the CALL, MEETING and NOTE channels", async () => {
    const { ctx, kopi } = await setup("comm-channels", [["communication", "CREATE"], ["communication", "READ"]]);
    for (const channel of ["CALL", "MEETING", "NOTE"] as const) {
      await logCommunication(ctx, { companyId: kopi.id, channel, direction: "OUTBOUND", body: "Logged " + channel.toLowerCase() });
      expect(await listCommunications(ctx, { channel })).toHaveLength(1);
    }
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ctx.workspaceId, action: "COMMUNICATION_LOGGED", summary: { contains: "meeting" } } });
    expect(audit.summary).toBe("Logged outbound meeting for Kopi Lane Holdings Pte. Ltd.");
  });

  it("turns an agent write into a PENDING proposal and writes no communication row", async () => {
    const { ctx, kopi } = await setup("comm-agent", [["communication", "CREATE"], ["communication", "READ"]]);
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "mcp" };
    const proposal = await logCommunication(agentCtx, { companyId: kopi.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "Draft reminder" });
    expect(proposal).toMatchObject({ kind: "proposed", proposalId: expect.any(String) });
    expect(await db.proposal.findFirst({ where: { workspaceId: ctx.workspaceId, resource: "communication", status: "PENDING", source: "AGENT" } })).not.toBeNull();
    expect(await listCommunications(ctx, { companyId: kopi.id })).toHaveLength(0);
  });

  it("refuses a company from another workspace and a ctx without permission", async () => {
    const { ctx, bareCtx, kopi } = await setup("comm-deny", [["communication", "CREATE"]]);
    const foreign = await makeWorkspace("comm-foreign");
    const foreignCompany = await db.company.create({ data: { workspaceId: foreign.id, uen: "201000999A", name: "Elsewhere Pte. Ltd." } });
    await expect(logCommunication(ctx, { companyId: foreignCompany.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "x" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(logCommunication(bareCtx, { companyId: kopi.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "x" })).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("acra", () => {
  it("searches by name and UEN prefix, pages by 50 with a count, and reads the sync state", async () => {
    const { ws, ctx } = await setup("acra", [["acra", "READ"]]);
    expect(await getAcraSyncState(ctx)).toBeNull();
    const rows = Array.from({ length: 55 }, (_, i) => ({
      workspaceId: ws.id, uen: "2019" + String(10000 + i) + "X", entityName: "Bulk Test Trading " + i, entityStatus: "Live", entityType: "Local company", dataAsOf: "2026-11-01",
    }));
    await db.acraEntity.createMany({ data: rows });
    await db.acraEntity.create({ data: { workspaceId: ws.id, uen: "201604421M", entityName: "HARBOURLINE LOGISTICS PTE. LTD.", entityStatus: "Live", entityType: "Local company", dataAsOf: "2026-11-01" } });
    const bulk = await searchAcraEntities(ctx, { query: "bulk test" });
    expect(bulk.rows).toHaveLength(ACRA_PAGE_SIZE);
    expect(bulk.total).toBe(55);
    const byUen = await searchAcraEntities(ctx, { query: "201604" });
    expect(byUen.rows.map((r) => r.entityName)).toEqual(["HARBOURLINE LOGISTICS PTE. LTD."]);
    await db.acraSyncState.create({ data: { workspaceId: ws.id, id: "main", entityCount: 56 } });
    expect((await getAcraSyncState(ctx))?.entityCount).toBe(56);
  });
});

describe("audit history filter", () => {
  it("classifies rows into change, docs, sign and agent kinds, and filters by kind", async () => {
    const { ctx, kopi } = await setup("audit", [["audit", "READ"]]);
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "mcp" };
    const entries: [Ctx, string][] = [
      [ctx, "COMPANY_UPDATED"],
      [ctx, "DOCUMENT_UPLOADED"],
      [ctx, "ENVELOPE_SENT"],
      [agentCtx, "COMPANY_UPDATED"],
      [ctx, "SIGN_IN"],
    ];
    for (const [entryCtx, action] of entries) {
      await db.$transaction((tx) => writeAudit(tx, entryCtx, { action, resource: "companies", resourceId: kopi.id, summary: action }));
    }
    const all = await listAuditForCompany(ctx, { companyId: kopi.id });
    expect(all.map((r) => r.kind).sort()).toEqual(["agent", "change", "change", "docs", "sign"]);
    for (const kind of ["change", "docs", "sign", "agent"] as const) {
      const rows = await listAuditForCompany(ctx, { companyId: kopi.id, kind });
      expect(rows).toHaveLength(kind === "change" ? 2 : 1);
      expect(rows.every((r) => r.kind === kind)).toBe(true);
    }
  });

  it("allows contact history with contact read alone, and refuses other resources without audit read", async () => {
    const { ctx, person } = await setup("audit-perm", [["contacts", "READ"]]);
    await db.auditLog.create({ data: { workspaceId: ctx.workspaceId, actorType: "PERSON", actorName: "Mei Ling Tan", channel: "PORTAL", action: "CONTACT_UPDATED", resource: "contacts", resourceId: person.id, summary: "x" } });
    expect(await listAuditForResource(ctx, { resource: "contacts", resourceId: person.id })).toHaveLength(1);
    await expect(listAuditForResource(ctx, { resource: "acra", resourceId: person.id })).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("shared people and addresses", () => {
  it("lists contacts linked to 2+ companies and addresses used by 2+ companies", async () => {
    const { ctx, kopi, harbour, solo } = await setup("shared", [["contacts", "READ"], ["companies", "READ"]]);
    const people = await listSharedPeople(ctx);
    expect(people).toHaveLength(1);
    expect(people[0]?.fullName).toBe("Lim Wei Jie");
    expect(people[0]?.companies.map((c) => c.companyId).sort()).toEqual([kopi.id, harbour.id].sort());
    const addresses = await listSharedAddresses(ctx);
    expect(addresses).toHaveLength(1);
    expect(addresses[0]?.companies.map((c) => c.companyId).sort()).toEqual([harbour.id, solo.id].sort());
  });
});
