import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { restoreDeletedItem } from "@/server/recycle-bin/restore-deleted-item";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const workspaces: string[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;
const GRANTS: [string, PermissionAction][] = [
  ["bin", "READ"],
  ["bin", "UPDATE"],
  ["bin", "DELETE"],
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["companies", "UPDATE"],
  ["companies", "DELETE"],
  ["templates", "READ"],
  ["templates", "UPDATE"],
  ["partials", "READ"],
  ["partials", "UPDATE"],
  ["generation", "READ"],
  ["generation", "UPDATE"],
];

async function tenant() {
  const ws = await makeWorkspace("bin");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("recycle bin", () => {
  it("lists a soft-deleted company and restores it through the company service", async () => {
    const { ctx } = await tenant();
    const company = await createCompany(ctx, { uen: "202699001k", name: "Kopi Lane Holdings" });
    await softDeleteCompany(ctx, { companyId: company.id, reason: "Duplicate" });

    const listed = await listDeletedItems(ctx);
    expect(listed.counts.company).toBe(1);
    expect(listed.items[0]).toMatchObject({ kind: "company", id: company.id, label: "Kopi Lane Holdings", reason: "Duplicate" });

    await restoreDeletedItem(ctx, { kind: "company", id: company.id });
    const row = await db.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(row.deletedAt).toBeNull();
    expect((await listDeletedItems(ctx)).counts.company).toBe(0);
  });

  it("restores an archived template as it was, on or off, and audits it", async () => {
    const { ctx, ws, user } = await tenant();
    for (const isActive of [true, false]) {
      const template = await db.documentTemplate.create({
        data: { workspaceId: ws.id, name: "Board Resolution", content: "<p>Kopi Lane</p>", createdById: user.id, isActive, deletedAt: daysAgo(2) },
      });
      await restoreDeletedItem(ctx, { kind: "template", id: template.id });
      expect(await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } })).toMatchObject({ deletedAt: null, isActive });
    }
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "TEMPLATE_RESTORED" } })).toBe(2);
  });

  it("refuses a restore by a system job and a restore without the bin permission", async () => {
    const { ws, ctx } = await tenant();
    const template = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Scope of work", content: "<p>x</p>", createdById: ctx.userId!, deletedAt: daysAgo(1) },
    });
    const systemCtx: Ctx = makeSystemCtx(ws.id, "Job", ["bin:update", "partials:update"]);
    await expect(restoreDeletedItem(systemCtx, { kind: "partial", id: template.id })).rejects.toBeInstanceOf(PermissionError);
    const role = await makeRole(ws.id, [["partials", "UPDATE"]]);
    const limited = personCtx(ctx.userId!, ws.id, role.id);
    await expect(restoreDeletedItem(limited, { kind: "partial", id: template.id })).rejects.toBeInstanceOf(PermissionError);
  });

  it("purges only what is older than the cutoff and leaves companies and referenced records in place", async () => {
    const { ctx, ws, user } = await tenant();
    const company = await createCompany(ctx, { uen: "202699002m", name: "Harbourline Logistics" });
    await db.company.update({ where: { id: company.id }, data: { deletedAt: daysAgo(40), deletedReason: "Test" } });

    const oldPartial = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Old clause", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(40) },
    });
    const recentPartial = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Recent clause", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(3) },
    });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Engagement letter", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(40) },
    });
    const generated = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Engagement letter for Harbourline", content: "<p>x</p>", createdById: user.id, templateId: template.id, deletedAt: daysAgo(40) },
    });

    // Survivors: an old template still used by a live generated document, and an old partial a service variant points at.
    const keptTemplate = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Kept template", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(40) },
    });
    const liveDoc = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Live letter", content: "<p>x</p>", createdById: user.id, templateId: keptTemplate.id },
    });
    const usedPartial = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Used clause", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(40) },
    });
    const catalog = await makeServiceCatalog(ws.id);
    await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: usedPartial.id } });

    const systemCtx = makeSystemCtx(ws.id, "Recycle bin purge", ["bin:delete"]);
    const result = await purgeDeletedBefore(systemCtx, daysAgo(30));
    expect(result.purged).toBeGreaterThanOrEqual(3);
    // One summary row records the whole run, beside each purge's own row.
    const run = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "BIN_PURGE_RUN" } });
    expect(run.after).toMatchObject({ purged: result.purged, skipped: result.skipped });
    // Agents never empty the bin.
    await expect(purgeDeletedBefore({ ...systemCtx, actor: "agent", channel: "mcp" }, daysAgo(30))).rejects.toBeInstanceOf(PermissionError);

    expect(await db.templatePartial.findUnique({ where: { id: oldPartial.id } })).toBeNull();
    expect(await db.generatedDocument.findUnique({ where: { id: generated.id } })).toBeNull();
    expect(await db.documentTemplate.findUnique({ where: { id: template.id } })).toBeNull();
    expect(await db.templatePartial.findUnique({ where: { id: recentPartial.id } })).not.toBeNull();
    expect(await db.company.findUnique({ where: { id: company.id } })).not.toBeNull();
    expect(await db.documentTemplate.findUnique({ where: { id: keptTemplate.id } })).not.toBeNull();
    expect(await db.generatedDocument.findUnique({ where: { id: liveDoc.id } })).not.toBeNull();
    expect(await db.templatePartial.findUnique({ where: { id: usedPartial.id } })).not.toBeNull();

    const purgeAudits = await db.auditLog.count({ where: { workspaceId: ws.id, action: "BIN_PURGED" } });
    expect(purgeAudits).toBeGreaterThanOrEqual(3);
  });

  it("hides generated documents the system retired from the bin list", async () => {
    const { ws, user, ctx } = await tenant();
    await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Failed agreement letter", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(1), discardedBySystem: true },
    });
    const kept = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Deleted by Arjun", content: "<p>x</p>", createdById: user.id, deletedAt: daysAgo(1) },
    });
    const listed = await listDeletedItems(ctx);
    const generated = listed.items.filter((item) => item.kind === "generated");
    expect(generated.map((item) => item.id)).toEqual([kept.id]);
  });
});
