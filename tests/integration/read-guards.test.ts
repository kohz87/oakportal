import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { countServicesByStatus } from "@/server/client-services/count-services-by-status";
import { templateDocumentCounts } from "@/server/templates/template-document-counts";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let templatesOnly: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  staff = await makeVaultUser("read-guards-none", [["companies", "READ"]]);
  templatesOnly = await makeVaultUser("read-guards-templates", [["templates", "READ"]]);
  const template = await db.documentTemplate.create({
    data: { workspaceId: templatesOnly.workspaceId, name: "Engagement letter", content: "<p>x</p>", createdById: templatesOnly.userId },
  });
  await db.generatedDocument.create({
    data: { workspaceId: templatesOnly.workspaceId, title: "Letter for Kopi Lane", content: "<p>x</p>", createdById: templatesOnly.userId, templateId: template.id },
  });
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, templatesOnly.workspaceId);
});

describe("read guards", () => {
  it("counts services only for someone who can read services", async () => {
    await expect(countServicesByStatus(staff.ctx)).rejects.toBeInstanceOf(PermissionError);
  });

  it("gives template counts from generated documents only to someone who can read them", async () => {
    expect((await templateDocumentCounts(templatesOnly.ctx)).size).toBe(0);
  });
});
