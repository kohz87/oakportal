import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { purgeTemplatePartials } from "@/server/recycle-bin/purge-template-partials";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { findChangedClauses } from "@/server/templates/versions/find-changed-clauses";
import { getTemplateVersion } from "@/server/templates/versions/get-template-version";
import { listPartialVersions } from "@/server/templates/versions/list-partial-versions";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ...["templates", "partials"].flatMap((resource) => (["CREATE", "READ", "UPDATE", "DELETE"] as const).map((action) => [resource, action] as [string, typeof action])),
  ["bin", "DELETE"],
];
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function person(label: string, grants = GRANTS) {
  const user = await makeVaultUser(label, grants);
  workspaces.push(user.workspaceId);
  return user;
}
const docOf = (text: string) => ({ type: "doc", content: text.split("\n").map((line) => ({ type: "paragraph", content: line === "" ? [] : [{ type: "text", text: line }] })) });
const clause = (name: string, text: string, displayName = "ZZ UX TEST " + name) => ({ name, displayName, category: "OTHER", contentJson: docOf(text) });
const partial = (id: string) => db.templatePartial.findUniqueOrThrow({ where: { id } });

describe("versions of a standard clause (integration)", () => {
  it("keeps each published version, not drafts, and publishes an old one again as a new version", async () => {
    const user = await person("pv-kinds");
    const { value: made } = await createPartial(user.ctx, clause("scope", "First"));
    await updatePartial(user.ctx, made.id, clause("scope", "Second"));
    await savePartialDraft(user.ctx, made.id, clause("scope", "Unpublished"));
    expect(await restorePartialVersion(user.ctx, { partialId: made.id, version: 1, seenVersion: 2 })).toEqual({ version: 3 });
    expect((await listPartialVersions(user.ctx, made.id)).map((row) => [row.version, row.reason, row.restoredFrom])).toEqual([[3, "restored", 1], [2, "published", null], [1, "created", null]]);
    expect((await partial(made.id)).content).toBe(made.content);
    // The draft is somebody's unfinished work: a restore leaves it alone.
    expect(await db.templatePartialDraft.count({ where: { partialId: made.id } })).toBe(1);
    await restorePartialVersion(user.ctx, { partialId: made.id, version: 2 });
    expect((await partial(made.id)).contentJson).toEqual(docOf("Second"));
    const audit = JSON.stringify(await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: "PARTIAL_VERSION_RESTORED" } }));
    expect(audit).toContain("Restored version 1 of section scope");
    expect(audit).not.toContain("First");
  });

  it("the first publish after history began also keeps the wording it replaces", async () => {
    const user = await person("pv-before");
    const old = await db.templatePartial.create({ data: { workspaceId: user.workspaceId, name: "old", header: "ZZ Heading", content: "<p>Old</p>", contentJson: docOf("Old"), version: 4, createdById: user.userId } });
    await updatePartial(user.ctx, old.id, clause("old", "New"));
    const rows = await db.templatePartialVersion.findMany({ where: { partialId: old.id }, orderBy: { version: "asc" } });
    expect(rows.map((row) => [row.version, row.reason, row.content, row.header, row.savedById])).toEqual([[4, "before_history", "<p>Old</p>", "ZZ Heading", null], [5, "published", "<p>New</p>", "ZZ Heading", user.userId]]);
  });

  it("a restore keeps the reference name templates use, even when the clause was called something else then", async () => {
    const user = await person("pv-name");
    const { value: made } = await createPartial(user.ctx, clause("first-name", "First"));
    await updatePartial(user.ctx, made.id, clause("second-name", "Second"));
    await createTemplate(user.ctx, { name: "ZZ UX TEST Uses it", category: "OTHER", pageSize: "A4", contentJson: docOf("{{> second-name}}") });
    await createPartial(user.ctx, clause("first-name", "Somebody else's"));
    await restorePartialVersion(user.ctx, { partialId: made.id, version: 1 });
    expect(await partial(made.id)).toMatchObject({ name: "second-name", content: made.content });
  });

  it("refuses an empty or Word version, the current one, a stale page, agents, readers and other workspaces", async () => {
    const user = await person("pv-guards");
    const { value: made } = await createPartial(user.ctx, clause("guards", ""));
    await updatePartial(user.ctx, made.id, clause("guards", "Second"));
    await updatePartial(user.ctx, made.id, clause("guards", "Third"));
    const restore = (ctx: typeof user.ctx, version: number, seenVersion?: number) => restorePartialVersion(ctx, { partialId: made.id, version, seenVersion });
    await expect(restore(user.ctx, 1)).rejects.toThrow("This version is empty");
    await expect(restore(user.ctx, 3)).rejects.toBeInstanceOf(ValidationError);
    await expect(restore(user.ctx, 2, 2)).rejects.toBeInstanceOf(ConflictError);
    await expect(restore(user.ctx, 8)).rejects.toBeInstanceOf(NotFoundError);
    await expect(restore({ ...user.ctx, actor: "agent", channel: "mcp" }, 2)).rejects.toBeInstanceOf(PermissionError);
    const reader = await person("pv-reader", [["partials", "READ"]]);
    await expect(restore(reader.ctx, 2)).rejects.toBeInstanceOf(PermissionError);
    const outsider = await person("pv-outsider");
    await expect(restore(outsider.ctx, 2)).rejects.toBeInstanceOf(NotFoundError);
    expect(await listPartialVersions(outsider.ctx, made.id)).toEqual([]);
    await db.templatePartialVersion.updateMany({ where: { partialId: made.id, version: 2 }, data: { contentJson: { oakDoc: { storageKey: "zz", sha256: "a".repeat(64) } } } });
    await expect(restore(user.ctx, 2)).rejects.toThrow("Word file from Oakcloud");
    expect((await partial(made.id)).version).toBe(3);
  });

  it("two restores at once: one wins, one is told", async () => {
    const user = await person("pv-race");
    const { value: made } = await createPartial(user.ctx, clause("race", "First"));
    await updatePartial(user.ctx, made.id, clause("race", "Second"));
    const results = await Promise.allSettled([1, 2].map(() => restorePartialVersion(user.ctx, { partialId: made.id, version: 1, seenVersion: 2 })));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.find((result) => result.status === "rejected")?.reason).toBeInstanceOf(ConflictError);
  });

  it("removing a clause for good removes its versions", async () => {
    const user = await person("pv-purge");
    const { value: made } = await createPartial(user.ctx, clause("purge", "First"));
    await db.templatePartial.update({ where: { id: made.id }, data: { deletedAt: new Date("2026-01-01T00:00:00Z") } });
    expect(await purgeTemplatePartials(user.ctx, new Date("2026-02-01T00:00:00Z"))).toEqual({ purged: 1, skipped: 0 });
    expect(await db.templatePartialVersion.count({ where: { partialId: made.id } })).toBe(0);
  });
});

describe("the clauses a template version was kept with (integration)", () => {
  it("notes them through nested clauses (a loop included), tells what changed since, and a template restore changes no clause", async () => {
    const user = await person("pv-clauses");
    const { value: inner } = await createPartial(user.ctx, clause("inner", "Back to\n{{> outer}}"));
    const { value: outer } = await createPartial(user.ctx, clause("outer", "Holds\n{{> inner}}"));
    const uses = (text: string) => ({ name: "ZZ UX TEST Uses", category: "OTHER", pageSize: "A4", contentJson: docOf(text) });
    const { value: made } = await createTemplate(user.ctx, uses("{{> outer}}\n{{> nothing}}"));
    const first = await getTemplateVersion(user.ctx, made.id, 1);
    expect(first.clauseVersions).toEqual([{ partialId: inner.id, name: "inner", version: 1 }, { partialId: outer.id, name: "outer", version: 1 }]);
    expect(await findChangedClauses(user.ctx, first.clauseVersions)).toEqual({ changed: [], missing: [] });
    await updatePartial(user.ctx, inner.id, clause("inner", "Other words"));
    expect(await findChangedClauses(user.ctx, first.clauseVersions)).toEqual({ changed: ["ZZ UX TEST inner"], missing: [] });
    await updateTemplate(user.ctx, made.id, uses("No clause"));
    await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1 });
    expect((await getTemplateVersion(user.ctx, made.id, 3)).clauseVersions).toEqual([{ partialId: inner.id, name: "inner", version: 2 }, { partialId: outer.id, name: "outer", version: 1 }]);
    expect((await partial(inner.id)).version).toBe(2);
    // A clause purged and made again under the same name is another clause, though its version may be the same.
    await db.templatePartial.delete({ where: { id: outer.id } });
    await db.templatePartial.update({ where: { id: inner.id }, data: { deletedAt: new Date() } });
    await createPartial(user.ctx, clause("outer", "Made again"));
    expect(await findChangedClauses(user.ctx, first.clauseVersions)).toEqual({ changed: ["ZZ UX TEST outer"], missing: ["inner"] });
  });
});
