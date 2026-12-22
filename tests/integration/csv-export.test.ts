import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { buildAuditCsv } from "@/server/audit-log/build-audit-csv";
import { exportAcraEntities } from "@/server/csv-export/export-acra-entities";
import { exportCompanyHistory } from "@/server/csv-export/export-company-history";
import { exportContactHistory } from "@/server/csv-export/export-contact-history";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function tenant(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  const contact = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Lim Wei Jie", contactType: "INDIVIDUAL" } });
  return { ws, company, contact, ctx: personCtx(user.id, ws.id, role.id) };
}

async function log(ctx: ReturnType<typeof personCtx>, resource: string, resourceId: string, action: string, summary: string) {
  await getScopedDb(ctx).$transaction((tx) => writeAudit(tx, ctx, { action, resource, resourceId, summary, before: { idNumber: "S1234567D" } }));
}

describe("company history export", () => {
  it("exports the filtered rows, masks ID numbers, drops values and audits the export", async () => {
    const t = await tenant("csv-co", [["companies", "READ"]]);
    await log(t.ctx, "companies", t.company.id, "COMPANY_UPDATED", "=Kopi Lane for S1234567D");
    const result = await exportCompanyHistory(t.ctx, { id: t.company.id });
    const csv = buildAuditCsv(result.rows);
    expect(csv).toContain("COMPANY_UPDATED");
    expect(csv).toContain("'=Kopi Lane");
    expect(csv).not.toContain("S1234567D");
    expect(csv).not.toContain("before");
    expect(result.name).toBe("Kopi Lane Holdings Pte. Ltd.");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.ws.id, action: "COMPANY_HISTORY_EXPORTED" } });
    expect(audit.resourceId).toBe(t.company.id);
    expect(audit.before).toBeNull();
    expect(JSON.stringify(audit.after)).not.toContain("Kopi");
  });

  it("applies the kind filter", async () => {
    const t = await tenant("csv-kind", [["companies", "READ"]]);
    await log(t.ctx, "companies", t.company.id, "COMPANY_UPDATED", "Updated the company");
    const docs = await exportCompanyHistory(t.ctx, { id: t.company.id, kind: "sign" });
    expect(docs.rows.map((r) => r.action)).not.toContain("COMPANY_UPDATED");
  });

  it("refuses a person with no audit or company read, and another workspace's company", async () => {
    const t = await tenant("csv-deny", []);
    await expect(exportCompanyHistory(t.ctx, { id: t.company.id })).rejects.toBeInstanceOf(PermissionError);
    const other = await tenant("csv-other", [["companies", "READ"]]);
    await expect(exportCompanyHistory(other.ctx, { id: t.company.id })).rejects.toBeInstanceOf(NotFoundError);
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "COMPANY_HISTORY_EXPORTED" } })).toBe(0);
  });
});

describe("contact history export", () => {
  it("exports one contact's rows only, masked, and audits it", async () => {
    const t = await tenant("csv-ct", [["contacts", "READ"]]);
    const other = await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "Priya Raman", contactType: "INDIVIDUAL" } });
    await log(t.ctx, "contacts", t.contact.id, "ID_NUMBER_VIEWED", "Viewed ID S1234567D");
    await log(t.ctx, "contacts", other.id, "CONTACT_UPDATED", "Updated Priya");
    const result = await exportContactHistory(t.ctx, { id: t.contact.id });
    const csv = buildAuditCsv(result.rows);
    expect(csv).toContain("ID_NUMBER_VIEWED");
    expect(csv).not.toContain("Priya");
    expect(csv).not.toContain("S1234567D");
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "CONTACT_HISTORY_EXPORTED", resourceId: t.contact.id } })).toBe(1);
  });

  it("refuses without permission and for a contact in another workspace", async () => {
    const t = await tenant("csv-ct-deny", []);
    await expect(exportContactHistory(t.ctx, { id: t.contact.id })).rejects.toBeInstanceOf(PermissionError);
    const other = await tenant("csv-ct-other", [["contacts", "READ"]]);
    await expect(exportContactHistory(other.ctx, { id: t.contact.id })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("ACRA export", () => {
  it("exports this workspace's rows with the search applied, and audits", async () => {
    const t = await tenant("csv-acra", [["acra", "READ"]]);
    const other = await tenant("csv-acra-other", [["acra", "READ"]]);
    const base = { entityStatus: "Live", entityType: "Local company", dataAsOf: "2026-11-01" };
    await db.acraEntity.createMany({
      data: [
        { workspaceId: t.ws.id, uen: "201812345K", entityName: "KOPI LANE HOLDINGS PTE. LTD.", ...base },
        { workspaceId: t.ws.id, uen: "201604421M", entityName: "HARBOURLINE LOGISTICS PTE. LTD.", ...base },
        { workspaceId: other.ws.id, uen: "201955512R", entityName: "SAFFRON AND SAGE PTE. LTD.", ...base },
      ],
    });
    const all = await exportAcraEntities(t.ctx, {});
    expect(all.rows.map((r) => r.uen)).toEqual(["201604421M", "201812345K"]);
    const some = await exportAcraEntities(t.ctx, { query: "kopi" });
    expect(some.rows.map((r) => r.uen)).toEqual(["201812345K"]);
    // Regression: the file was always by name, whatever order the page showed.
    const byUen = await exportAcraEntities(t.ctx, { sort: { key: "uen", dir: "desc" } });
    expect(byUen.rows.map((r) => r.uen)).toEqual(["201812345K", "201604421M"]);
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "ACRA_EXPORTED" } })).toBe(3);
  });

  it("gives an empty list for an empty register and refuses without acra read", async () => {
    const t = await tenant("csv-acra-empty", [["acra", "READ"]]);
    expect((await exportAcraEntities(t.ctx, {})).rows).toEqual([]);
    const denied = await tenant("csv-acra-deny", []);
    await expect(exportAcraEntities(denied.ctx, {})).rejects.toBeInstanceOf(PermissionError);
  });
});
