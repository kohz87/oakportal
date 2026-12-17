// @vitest-environment node
import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ"][] = [
  ["templates", "READ"],
  ["companies", "READ"],
];
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// Regression: a list entry ("repeaterName") in a Word template's placeholders was offered as a shared value labelled "Repeat contacts applicant".
describe("generation field keys (integration)", () => {
  it("offers no repeat key for a template whose list entry names the section", async () => {
    const user = await makeVaultUser("field-keys-list", GRANTS);
    workspaces.push(user.workspaceId);
    await db.documentTemplate.create({
      data: {
        workspaceId: user.workspaceId,
        name: "ZZ UX TEST Application",
        category: "OTHER",
        pageSize: "A4",
        content: "<p>Word-format template.</p>",
        contentJson: { oakDoc: { sha256: "zz", fileName: "ZZ.docx", fileSize: 10, storageKey: "zz", schemaVersion: 1 }, oakDocPartials: [] },
        placeholders: [
          { key: "repeat.contacts.applicant", fieldKind: "repeaterName", label: "Applicant" },
          { key: "custom.agm_date", type: "date" },
        ],
        createdById: user.userId,
      },
    });
    const sources = await listGenerationSources(user.ctx);
    const keys = JSON.stringify(sources);
    expect(keys).not.toContain("repeat.contacts.applicant");
    expect(keys).toContain("custom.agm_date");
  });

  // Regression: the list was cut at 500, so company 501 onwards could never be picked.
  it("offers every company, past 500", async () => {
    const user = await makeVaultUser("field-keys-companies", GRANTS);
    workspaces.push(user.workspaceId);
    await db.company.createMany({
      data: Array.from({ length: 500 }, (_, index) => ({ workspaceId: user.workspaceId, uen: "2019" + String(index).padStart(5, "0") + "Z", name: "ZZ UX TEST Company " + String(index).padStart(3, "0") })),
    });
    expect((await listGenerationSources(user.ctx)).companies).toHaveLength(501);
  });
});
