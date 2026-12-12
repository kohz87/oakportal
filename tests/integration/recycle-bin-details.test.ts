import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { archivePartial } from "@/server/templates/archive-partial";
import { archiveTemplate } from "@/server/templates/archive-template";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { uniqueSuffix } from "./helpers/unique-suffix";

const workspaces: string[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;
const GRANTS: [string, PermissionAction][] = [
  ["bin", "READ"],
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["companies", "DELETE"],
  ["contacts", "READ"],
  ["templates", "READ"],
  ["templates", "DELETE"],
  ["partials", "READ"],
  ["partials", "DELETE"],
  ["forms", "READ"],
  ["generation", "READ"],
];

async function tenant() {
  const ws = await makeWorkspace("bin-details");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, role, ctx: personCtx(user.id, ws.id, role.id) };
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("recycle bin details", () => {
  it("names who deleted a company, template and partial", async () => {
    const { ws, user, ctx } = await tenant();
    const company = await createCompany(ctx, { uen: "202699101k", name: "Kopi Lane Holdings" });
    await softDeleteCompany(ctx, { companyId: company.id, reason: "Duplicate" });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board resolution", content: "<p>x</p>", createdById: user.id },
    });
    const partial = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Scope of work", content: "<p>x</p>", createdById: user.id },
    });
    await archiveTemplate(ctx, template.id);
    await archivePartial(ctx, partial.id);

    const items = (await listDeletedItems(ctx)).items;
    expect(items.find((item) => item.kind === "company" && item.id === company.id)?.deletedByName).toBe("Arjun Nair");
    expect(items.find((item) => item.kind === "template" && item.id === template.id)?.deletedByName).toBe("Arjun Nair");
    expect(items.find((item) => item.kind === "partial" && item.id === partial.id)?.deletedByName).toBe("Arjun Nair");
  });

  it("reads every kind of imported delete entry", async () => {
    const { ws, user, ctx } = await tenant();
    const contact = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Siti Rahman", deletedAt: new Date() } });
    const suffix = uniqueSuffix();
    const form = await db.form.create({
      data: { workspaceId: ws.id, title: "Intake form", slug: "intake-" + suffix, publicId: "pub-" + suffix, deletedAt: new Date() },
    });
    const generated = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Resolution draft", content: "<p>x</p>", createdById: user.id, deletedAt: new Date() },
    });
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "202699103k", name: "Kopi Lane Holdings", deletedAt: new Date() } });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board resolution", content: "<p>x</p>", createdById: user.id, deletedAt: new Date() },
    });
    const partial = await db.templatePartial.create({
      data: { workspaceId: ws.id, name: "Scope of work", content: "<p>x</p>", createdById: user.id, deletedAt: new Date() },
    });
    const imported = [
      { kind: "company", resource: "Company", action: "DELETE", resourceId: company.id },
      { kind: "contact", resource: "Contact", action: "DELETE", resourceId: contact.id },
      { kind: "form", resource: "Form", action: "DELETE", resourceId: form.id },
      { kind: "generated", resource: "GeneratedDocument", action: "DELETE", resourceId: generated.id },
      { kind: "template", resource: "DocumentTemplate", action: "DOCUMENT_TEMPLATE_DELETED", resourceId: template.id },
      { kind: "partial", resource: "TemplatePartial", action: "DELETE", resourceId: partial.id },
    ];
    for (const entry of imported) {
      await db.auditLog.create({
        data: {
          workspaceId: ws.id,
          actorType: "PERSON",
          actorId: user.id,
          actorName: "Imported from Oakcloud",
          channel: "PORTAL",
          action: entry.action,
          resource: entry.resource,
          resourceId: entry.resourceId,
          summary: "Deleted",
        },
      });
    }

    const items = (await listDeletedItems(ctx)).items;
    for (const entry of imported) {
      const found = items.find((item) => item.kind === entry.kind && item.id === entry.resourceId);
      expect(found?.deletedByName, entry.resource).toBe("Arjun Nair");
    }
  });

  it("takes the newest entry and never shows the import placeholder", async () => {
    const { ws, user, role, ctx } = await tenant();
    const mei = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(mei.id, ws.id, role.id);
    const reused = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Siti Rahman", deletedAt: new Date() } });
    await db.auditLog.create({
      data: {
        workspaceId: ws.id,
        at: daysAgo(2),
        actorType: "PERSON",
        actorId: mei.id,
        actorName: "Mei Ling Tan",
        channel: "PORTAL",
        action: "DELETE",
        resource: "Contact",
        resourceId: reused.id,
        summary: "Deleted",
      },
    });
    await db.auditLog.create({
      data: {
        workspaceId: ws.id,
        actorType: "PERSON",
        actorId: user.id,
        actorName: "Arjun Nair",
        channel: "PORTAL",
        action: "DELETE",
        resource: "Contact",
        resourceId: reused.id,
        summary: "Deleted",
      },
    });
    const placeholder = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Ahmad Yusof", deletedAt: new Date() } });
    await db.auditLog.create({
      data: {
        workspaceId: ws.id,
        actorType: "PERSON",
        actorId: null,
        actorName: "Imported from Oakcloud",
        channel: "PORTAL",
        action: "DELETE",
        resource: "Contact",
        resourceId: placeholder.id,
        summary: "Deleted",
      },
    });
    const none = await db.contact.create({ data: { workspaceId: ws.id, fullName: "Lim Wei", deletedAt: new Date() } });

    const items = (await listDeletedItems(ctx)).items;
    expect(items.find((item) => item.id === reused.id)?.deletedByName).toBe("Arjun Nair");
    expect(items.find((item) => item.id === placeholder.id)?.deletedByName).toBeNull();
    expect(items.find((item) => item.id === none.id)?.deletedByName).toBeNull();
  });

  it("describes a deleted generated document", async () => {
    const { ws, user, ctx } = await tenant();
    const company = await createCompany(ctx, { uen: "202699102k", name: "Kopi Lane Holdings" });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board resolution", content: "<p>x</p>", createdById: user.id },
    });
    const withBoth = await db.generatedDocument.create({
      data: {
        workspaceId: ws.id,
        title: "Resolution with company",
        content: "<p>x</p>",
        createdById: user.id,
        companyId: company.id,
        templateId: template.id,
        templateVersion: 2,
        deletedAt: new Date(),
      },
    });
    const withNeither = await db.generatedDocument.create({
      data: { workspaceId: ws.id, title: "Loose draft", content: "<p>x</p>", createdById: user.id, deletedAt: new Date() },
    });

    const items = (await listDeletedItems(ctx)).items;
    const detailOf = (id: string) => items.find((item) => item.kind === "generated" && item.id === id)?.detail;
    expect(detailOf(withBoth.id)?.startsWith("Kopi Lane Holdings · Board resolution v2 · Draft · Created ")).toBe(true);
    expect(detailOf(withNeither.id)?.startsWith("No company · No template · ")).toBe(true);
  });
});
