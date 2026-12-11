import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { buildAuditCsv } from "@/server/audit-log/build-audit-csv";
import { countAuditStats } from "@/server/audit-log/count-audit-stats";
import { countFailedSignIns } from "@/server/audit-log/count-failed-sign-ins";
import { exportAuditLog } from "@/server/audit-log/export-audit-log";
import { getAuditEntry } from "@/server/audit-log/get-audit-entry";
import { listAuditLog } from "@/server/audit-log/list-audit-log";
import { singaporeDayStart } from "@/server/audit-log/singapore-day-start";
import { loadAuditDetail } from "@/app/(staff)/setup/audit/_lib/load-audit-detail";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const workspaces: string[] = [];
const AUDIT_READ: [string, PermissionAction][] = [["audit", "READ"]];

async function tenant(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function record(
  ctx: Ctx,
  action: string,
  resource: string,
  summary: string,
  extra: { before?: object; after?: object } = {},
) {
  return getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action,
      resource,
      resourceId: "r-" + action,
      summary,
      ...extra,
    }),
  );
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("audit log", () => {
  it("lists, filters by channel and actor, and counts by channel", async () => {
    // Backup-lock tests write a system audit row into every workspace at any moment, so assert only on the rows this test wrote.
    const { ctx } = await tenant("audit-list", AUDIT_READ);
    const agentCtx: Ctx = { ...ctx, actor: "agent", channel: "mcp" };
    const systemCtx = makeSystemCtx(ctx.workspaceId, "Arjun Nair");
    await record(
      ctx,
      "COMPANY_UPDATED",
      "companies",
      "Updated Kopi Lane Holdings",
    );
    await record(
      agentCtx,
      "PROPOSAL_CREATED",
      "intake",
      "Drafted a change for review",
    );
    await record(systemCtx, "DOCUMENT_DELETED", "vault", "Deleted a receipt");

    const mine = ["COMPANY_UPDATED", "PROPOSAL_CREATED", "DOCUMENT_DELETED"];
    const all = await listAuditLog(ctx, { pageSize: 100 });
    expect(all.total).toBeGreaterThanOrEqual(3);
    const own = all.rows.filter((r) => mine.includes(r.action));
    expect(own).toHaveLength(3);
    expect(own[0]!.action).toBe("DOCUMENT_DELETED");

    const mcp = await listAuditLog(ctx, { channel: "MCP" });
    expect(mcp.rows.map((r) => r.action)).toEqual(["PROPOSAL_CREATED"]);

    const byActor = await listAuditLog(ctx, { actor: "arjun" });
    expect(byActor.rows.map((r) => r.action)).toEqual(["DOCUMENT_DELETED"]);

    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Singapore",
    });
    expect((await listAuditLog(ctx, { from: today, to: today })).total).toBeGreaterThanOrEqual(3);
    expect(
      (await listAuditLog(ctx, { from: "2001-01-01", to: "2001-01-02" })).total,
    ).toBe(0);

    const stats = await countAuditStats(ctx, new Date(Date.now() - 60_000));
    expect(stats.total).toBeGreaterThanOrEqual(3);
    expect(stats).toMatchObject({ mcp: 1, clientLink: 0 });
  });

  it("counts failed sign-ins since a moment", async () => {
    const { ctx } = await tenant("audit-failed", AUDIT_READ);
    expect(await countFailedSignIns(ctx, new Date(Date.now() - 86_400_000))).toBe(0);
    await record(ctx, "SIGN_IN_FAILED", "users", "Failed sign-in attempt");
    await record(ctx, "SIGN_IN_FAILED", "users", "Failed sign-in attempt");
    await record(ctx, "NOTE_ADDED", "companies", "A note");
    expect(await countFailedSignIns(ctx, new Date(Date.now() - 86_400_000))).toBe(2);
    expect(await countFailedSignIns(ctx, new Date(Date.now() + 60_000))).toBe(0);
  });

  it("lists, for today's Singapore day, exactly the failed sign-ins the tile counts", async () => {
    const { ctx } = await tenant("audit-failed-today", AUDIT_READ);
    const today = singaporeDayKey(new Date());
    const start = singaporeDayStart(today);
    for (const at of [new Date(start.getTime() - 1), start]) {
      await db.auditLog.create({
        data: { workspaceId: ctx.workspaceId, actorType: "SYSTEM", actorName: "System", channel: "PORTAL", action: "SIGN_IN_FAILED", resource: "users", summary: "Failed sign-in attempt", at },
      });
    }
    expect(await countFailedSignIns(ctx, start)).toBe(1);
    expect((await listAuditLog(ctx, { action: "SIGN_IN_FAILED", from: today, to: today })).total).toBe(1);
  });

  it("pages the list with the filters kept", async () => {
    const { ctx } = await tenant("audit-page", AUDIT_READ);
    for (let i = 0; i < 3; i++)
      await record(ctx, "NOTE_ADDED", "companies", "Note " + i);
    const first = await listAuditLog(ctx, {
      pageSize: 2,
      page: 1,
      action: "NOTE",
    });
    const second = await listAuditLog(ctx, {
      pageSize: 2,
      page: 2,
      action: "NOTE",
    });
    expect(first.pageCount).toBe(2);
    expect(first.rows).toHaveLength(2);
    expect(second.rows).toHaveLength(1);
  });

  it("shows a change with its secret values redacted in the detail", async () => {
    const { ctx } = await tenant("audit-detail", AUDIT_READ);
    await record(
      ctx,
      "CONNECTOR_UPDATED",
      "connectors",
      "Changed a connector",
      {
        before: { name: "Mail", apiKeyEncrypted: "cipher-old" },
        after: { name: "Mail relay", apiKeyEncrypted: "cipher-new" },
      },
    );
    const row = (await listAuditLog(ctx, { action: "CONNECTOR_UPDATED" }))
      .rows[0]!;
    const stored = await getAuditEntry(ctx, { entryId: row.id });
    expect(stored.before).toEqual({
      name: "Mail",
      apiKeyEncrypted: "cipher-old",
    });

    const detail = await loadAuditDetail(ctx, row.id);
    expect(detail).not.toBeNull();
    expect(detail!.rows.map((r) => r.path)).toEqual([
      "apiKeyEncrypted",
      "name",
    ]);
    expect(JSON.stringify(detail)).not.toMatch(/cipher-/);
    expect(await loadAuditDetail(ctx, "missing-entry-id")).toBeNull();
  });

  it("exports the filtered rows as CSV and audits the export", async () => {
    const { ctx } = await tenant("audit-export", AUDIT_READ);
    await record(ctx, "COMPANY_UPDATED", "companies", "Updated a company", {
      before: { name: "A" },
      after: { name: "B" },
    });
    const result = await exportAuditLog(ctx, { action: "COMPANY_UPDATED" });
    expect(result.rows).toHaveLength(1);
    expect(result.truncated).toBe(false);
    const csv = buildAuditCsv(result.rows);
    expect(csv).toContain("Updated a company");
    expect(csv).not.toMatch(/before|after/i);
    const logged = await db.auditLog.findFirst({
      where: { workspaceId: ctx.workspaceId, action: "AUDIT_EXPORTED" },
    });
    expect(logged).not.toBeNull();
  });

  it("refuses to list the audit log without the audit read permission", async () => {
    const { ctx } = await tenant("audit-denied", []);
    await expect(listAuditLog(ctx, {})).rejects.toBeInstanceOf(PermissionError);
    await expect(exportAuditLog(ctx, {})).rejects.toBeInstanceOf(
      PermissionError,
    );
  });
});
