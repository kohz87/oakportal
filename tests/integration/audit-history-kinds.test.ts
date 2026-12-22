import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { listAuditForResource } from "@/server/audit-history/list-audit-for-resource";
import { listCompanyHistory } from "@/server/audit-history/list-company-history";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

let workspaceId: string;
let ctx: Ctx;
let companyA: string;
let companyB: string;

type Row = { resource: string; resourceId: string; action: string; actorType?: "PERSON" | "AGENT"; channel?: "PORTAL" | "MCP" | "SCORE" };

async function audit(row: Row) {
  await db.auditLog.create({
    data: {
      workspaceId,
      actorType: row.actorType ?? "PERSON",
      actorName: "Mei Ling Tan",
      channel: row.channel ?? "PORTAL",
      action: row.action,
      resource: row.resource,
      resourceId: row.resourceId,
      summary: row.action + " " + row.resourceId,
    },
  });
}

beforeAll(async () => {
  const ws = await makeWorkspace("audit-kinds");
  workspaceId = ws.id;
  // Only companies:read: no audit read, no read on contacts or billing.
  const role = await makeRole(ws.id, [["companies", "READ"]]);
  const user = await makeUser({ name: "Daniel Ong" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  companyA = (await db.company.create({ data: { workspaceId, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } })).id;
  companyB = (await db.company.create({ data: { workspaceId, uen: "201998765B", name: "Harbourline Logistics Pte. Ltd." } })).id;
  // Company A: one row of each kind. Company B and a contact: agent rows that must never show on company A.
  await audit({ resource: "companies", resourceId: companyA, action: "COMPANY_UPDATED" });
  await audit({ resource: "companies", resourceId: companyA, action: "VAULT_FILE_ADDED" });
  await audit({ resource: "companies", resourceId: companyA, action: "ENVELOPE_SENT" });
  await audit({ resource: "companies", resourceId: companyA, action: "TASK_CREATED_VIA_SCORE", actorType: "AGENT", channel: "SCORE" });
  await audit({ resource: "companies", resourceId: companyB, action: "COMPANY_NOTE_VIA_SCORE", actorType: "AGENT", channel: "MCP" });
  await audit({ resource: "contacts", resourceId: "contact-x", action: "CONTACT_UPDATED", actorType: "AGENT", channel: "MCP" });
  await audit({ resource: "billing", resourceId: "bill-x", action: "BILLING_NOTE", channel: "SCORE" });
  await audit({ resource: "companies", resourceId: companyB, action: "COMPANY_UPDATED" });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("history kind filters stay inside the company", () => {
  const expected: Record<string, string[]> = {
    agent: ["TASK_CREATED_VIA_SCORE"],
    sign: ["ENVELOPE_SENT"],
    docs: ["VAULT_FILE_ADDED"],
    change: ["COMPANY_UPDATED"],
  };
  for (const kind of ["agent", "sign", "docs", "change"] as const) {
    it("kind " + kind + " returns only this company's rows of that kind", async () => {
      const { rows, total } = await listCompanyHistory(ctx, { companyId: companyA, withTotal: true, kind });
      expect(total).toBe(expected[kind].length);
      expect(rows.map((row) => row.action).sort()).toEqual(expected[kind]);
      expect(rows.every((row) => row.kind === kind)).toBe(true);
    });
  }

  it("with no kind returns all four rows of this company and nothing else", async () => {
    const { rows } = await listCompanyHistory(ctx, { companyId: companyA });
    expect(rows).toHaveLength(4);
  });

  it("counts the whole history, not just the page", async () => {
    const { rows, total } = await listCompanyHistory(ctx, { companyId: companyA, withTotal: true, limit: 3, page: 2 });
    expect(rows).toHaveLength(1);
    expect(total).toBe(4);
  });

  it("gives no total to someone who may not read companies or the audit log", async () => {
    const role = await makeRole(workspaceId, [["contacts", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST Reader" });
    await makeMembership(user.id, workspaceId, role.id);
    await expect(listCompanyHistory(personCtx(user.id, workspaceId, role.id), { companyId: companyA })).rejects.toThrow("permission");
  });

  it("listAuditForResource keeps its resource filter for every kind", async () => {
    for (const kind of ["agent", "sign", "docs", "change"] as const) {
      const rows = await listAuditForResource(ctx, { resource: "companies", resourceId: companyB, kind });
      expect(rows.every((row) => row.kind === kind)).toBe(true);
      expect(rows.map((row) => row.action)).not.toContain("TASK_CREATED_VIA_SCORE");
      expect(rows.length).toBeLessThanOrEqual(1);
    }
  });
});
