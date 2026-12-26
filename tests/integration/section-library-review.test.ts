import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createServiceVariant } from "@/server/catalog/create-service-variant";
import { updateServiceVariant } from "@/server/catalog/update-service-variant";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";
import { archivePartial } from "@/server/templates/archive-partial";
import { createPartial } from "@/server/templates/create-partial";
import { createLibrarySection } from "@/server/templates/library/create-library-section";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { templatesUsingPartial } from "@/server/templates/templates-using-partial";
import { updatePartial } from "@/server/templates/update-partial";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeVaultUser } from "./helpers/make-vault-user";

type Grant = [string, "CREATE" | "READ" | "UPDATE" | "DELETE"];
const ALL = ["templates", "partials", "catalog"].flatMap((resource) => (["CREATE", "READ", "UPDATE", "DELETE"] as const).map((action): Grant => [resource, action]));
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: object[]) => ({ type: "doc", content });
const signature = (role = "Director") => ({ type: "oakSignature", attrs: { role, fields: ["signature", "name", "date"] } });

describe("the section library, after its review (integration)", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = ALL) => {
    const user = await makeVaultUser("library-review-" + label, grants);
    created.push(user.workspaceId);
    return user;
  };
  type Person = Awaited<ReturnType<typeof person>>;
  const stored = (id: string) => db.templatePartial.findUniqueOrThrow({ where: { id } });
  const row = (user: Person, name: string, more: object) => db.templatePartial.create({ data: { workspaceId: user.workspaceId, name, displayName: "ZZ " + name, createdById: user.userId, content: "", ...more } });

  it("a scope of work never gets a signature block, whichever way it would come in", async () => {
    const user = await person("scope");
    const base = { name: "zz_scope", displayName: "ZZ Scope", category: "AGREEMENT" };
    const signed = doc(para("ZZ work"), signature());
    const refused = /can't hold a signature block.*Take the block out/;
    // Made, published and kept as a draft.
    await expect(createPartial(user.ctx, { ...base, contentJson: signed })).rejects.toThrow(refused);
    const { id } = (await createPartial(user.ctx, { ...base, contentJson: doc(para("ZZ work")) })).value;
    await expect(updatePartial(user.ctx, id, { ...base, contentJson: signed })).rejects.toThrow(refused);
    await expect(savePartialDraft(user.ctx, id, { ...base, contentJson: signed })).rejects.toThrow(refused);
    expect(await stored(id)).toMatchObject({ version: 1 });

    // An ordinary section with one becomes a scope: with its wording, or by its kind alone.
    const plain = { name: "zz_plain", displayName: "ZZ Plain", category: "OTHER" };
    const other = (await createPartial(user.ctx, { ...plain, contentJson: signed })).value;
    await expect(updatePartial(user.ctx, other.id, { ...plain, category: "AGREEMENT", contentJson: signed })).rejects.toThrow(refused);
    await expect(updatePartial(user.ctx, other.id, { ...plain, category: "AGREEMENT" })).rejects.toThrow(refused);
    await expect(savePartialDraft(user.ctx, other.id, { ...plain, category: "AGREEMENT" })).rejects.toThrow(refused);

    // A service picks it.
    const { variant, family } = await makeServiceCatalog(user.workspaceId);
    const pick = /“ZZ Plain” has a signature block.*Take the block out.*or choose another/;
    await expect(updateServiceVariant(user.ctx, { variantId: variant.id, sowPartialId: other.id })).rejects.toThrow(pick);
    const variantInput = { familyId: family.id, code: "ZZ2", name: "ZZ two", serviceCadence: "ANNUALLY" };
    await expect(createServiceVariant(user.ctx, { ...variantInput, sowPartialId: other.id })).rejects.toThrow(pick);
    await updatePartial(user.ctx, other.id, { ...plain, contentJson: doc(para("ZZ without")) });
    await updateServiceVariant(user.ctx, { variantId: variant.id, sowPartialId: other.id });

    // An ordinary section that a service uses, and an older version of it.
    const used = /is the scope of work of a service.*can't hold a signature block.*Take the block out/;
    await expect(updatePartial(user.ctx, other.id, { ...plain, contentJson: signed })).rejects.toThrow(used);
    await expect(savePartialDraft(user.ctx, other.id, { ...plain, contentJson: signed })).rejects.toThrow(used);
    await expect(restorePartialVersion(user.ctx, { partialId: other.id, version: 1 })).rejects.toThrow(/Version 1 has a signature block.*Copy the words/);
    expect(await stored(other.id)).toMatchObject({ version: 2 });
    // Without the service it may be signed again.
    await updateServiceVariant(user.ctx, { variantId: variant.id, sowPartialId: null });
    await restorePartialVersion(user.ctx, { partialId: other.id, version: 1 });
  });

  it("a service that takes a section and a publish that puts a signature block in it never both succeed", async () => {
    const user = await person("race");
    const base = { name: "zz_race", displayName: "ZZ Race", category: "OTHER" };
    const { variant } = await makeServiceCatalog(user.workspaceId);
    for (let round = 0; round < 6; round++) {
      await db.serviceVariant.update({ where: { id: variant.id }, data: { sowPartialId: null } });
      const { id } = (await createPartial(user.ctx, { ...base, name: base.name + round, contentJson: doc(para("ZZ")) })).value;
      const done = await Promise.allSettled([updateServiceVariant(user.ctx, { variantId: variant.id, sowPartialId: id }), updatePartial(user.ctx, id, { ...base, name: base.name + round, contentJson: doc(para("ZZ"), signature()) })]);
      expect(done.filter((one) => one.status === "fulfilled")).toHaveLength(1);
    }
  });

  it("names services only to somebody who may read the catalogue, and gives everybody the count", async () => {
    const user = await person("names", [["partials", "READ"], ["partials", "CREATE"]]);
    const { variant } = await makeServiceCatalog(user.workspaceId);
    const { id } = await createLibrarySection(user.ctx, { name: "ZZ Scope", category: "AGREEMENT", wording: "ZZ", use: "on" });
    await db.serviceVariant.update({ where: { id: variant.id }, data: { sowPartialId: id, name: "ZZ hidden service" } });
    expect((await listSectionUsers(user.ctx)).get(id)).toEqual({ count: 0, templates: [], services: [], serviceCount: 1 });
    const reader = await makeVaultUser("library-review-reader", [["partials", "READ"], ["catalog", "READ"]]);
    created.push(reader.workspaceId);
    const own = await row(reader, "zz_scope", { category: "AGREEMENT" });
    const catalog = await makeServiceCatalog(reader.workspaceId);
    await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: own.id } });
    expect((await listSectionUsers(reader.ctx)).get(own.id)).toEqual({ count: 0, templates: [], services: ["Annual compliance"], serviceCount: 1 });
  });

  it("counts templates kept only as HTML and Word templates with the section pinned, and keeps their sections out of the bin", async () => {
    const user = await person("where");
    const inner = await row(user, "zz_inner", { contentJson: doc(para("ZZ")) });
    // A section kept only as HTML that prints another.
    await row(user, "zz_outer", { content: "<p>ZZ {{&gt; zz_inner}}</p>" });
    const add = (name: string, more: object) => db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name, category: "LETTER", createdById: user.userId, placeholders: [], content: "", ...more } });
    const pin = { partialId: inner.id, version: 1, sha256: "b".repeat(64), storageKey: "zz", nested: [] };
    const oakDoc = { sha256: "a".repeat(64), storageKey: "zz", fileName: "zz.docx" };
    await add("ZZ 1 escaped", { content: "<p>{{&gt; zz_inner}}</p>" });
    await add("ZZ 2 plain", { content: "<p>{{> zz_inner}}</p>", contentJson: doc({ type: "paragraph" }) });
    await add("ZZ 3 through another", { content: "<p>{{&gt;&nbsp;<b>zz_outer</b>}}</p>" });
    await add("ZZ 4 Word", { contentJson: { oakDoc, oakDocPartials: [pin] } });
    await add("ZZ 5 Word, inside a pin", { contentJson: { oakDoc, oakDocPartials: [{ ...pin, partialId: "gone", nested: [pin] }] } });
    // Its editor text prints, so the HTML beside it does not.
    await add("ZZ 6 other text", { content: "<p>{{&gt; zz_inner}}</p>", contentJson: doc(para("ZZ own")) });
    const names = ["ZZ 1 escaped", "ZZ 2 plain", "ZZ 3 through another", "ZZ 4 Word", "ZZ 5 Word, inside a pin"];
    expect((await listSectionUsers(user.ctx)).get(inner.id)).toMatchObject({ count: 5, templates: names.map((name) => expect.objectContaining({ name })) });
    expect((await partialUsageCounts(user.ctx)).get("zz_inner")).toBe(5);
    expect((await templatesUsingPartial(user.ctx, "zz_inner")).map((one) => one.name)).toEqual(names);
    await expect(archivePartial(user.ctx, inner.id)).rejects.toThrow("ZZ 1 escaped");
  });

  it("says why a section without editor text cannot be published by its settings alone, and leaves its words as they are", async () => {
    const user = await person("old");
    const old = await row(user, "zz_html", { content: "<p>ZZ imported words</p>" });
    const word = await row(user, "zz_word", { content: '<p data-oakdoc-partial="true">Word-native partial.</p>', contentJson: { oakDoc: { sha256: "a", storageKey: "x", fileName: "a.docx" } } });
    for (const [one, why] of [[old, /older text.*Open it in Setup › Templates › Sections and publish/], [word, /still a Word file.*Convert it/]] as const) {
      const input = { name: one.name, displayName: one.displayName, category: "OTHER", settings: { use: "required" } };
      await expect(updatePartial(user.ctx, one.id, input)).rejects.toThrow(why);
      await expect(savePartialDraft(user.ctx, one.id, input)).rejects.toThrow(why);
      expect(await stored(one.id)).toEqual(one);
      // A draft without words, as the page saved one when it opened such a section empty, changes nothing.
      await db.templatePartialDraft.create({ data: { workspaceId: user.workspaceId, partialId: one.id, name: one.name, displayName: one.displayName, category: "OTHER", contentJson: doc({ type: "paragraph" }), savedById: user.userId } });
      await expect(updatePartial(user.ctx, one.id, input)).rejects.toThrow(why);
      await db.templatePartialDraft.deleteMany({ where: { partialId: one.id } });
    }
    // With its words, as its page sends them, it is a section like any other.
    await updatePartial(user.ctx, old.id, { name: "zz_html", displayName: "ZZ", category: "OTHER", settings: { use: "required" }, contentJson: doc(para("ZZ imported words")) });
    expect(await stored(old.id)).toMatchObject({ version: 2, settings: { use: "required" }, content: expect.stringContaining("ZZ imported words") });
  });

  it("takes a section that is only a signature block as a standard resolution", async () => {
    const user = await person("only");
    const { id } = (await createPartial(user.ctx, { name: "zz_only", displayName: "ZZ Only", category: "RESOLUTION", contentJson: doc(signature("")) })).value;
    const clause = (await loadResolutionClauses(user.ctx, [id])).get(id)!;
    expect([clause.problem, clause.doc]).toEqual([undefined, doc(signature(""))]);
    const blank = await row(user, "zz_blank", { contentJson: doc({ type: "paragraph" }) });
    expect((await loadResolutionClauses(user.ctx, [blank.id])).get(blank.id)!.problem).toContain("has no text yet");
  });

  it("a refusal speaks of sections", async () => {
    const reader = await person("words", [["partials", "READ"]]);
    await expect(createLibrarySection(reader.ctx, { name: "ZZ", category: "OTHER", wording: "", use: "on" })).rejects.toThrow("You do not have permission to create sections.");
  });
});
