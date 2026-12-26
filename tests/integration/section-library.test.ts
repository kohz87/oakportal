import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { librarySectionNode } from "@/lib/templates/library/library-section-node";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { archivePartial } from "@/server/templates/archive-partial";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { createLibrarySection } from "@/server/templates/library/create-library-section";
import { listLibrarySections } from "@/server/templates/library/list-library-sections";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { saveSectionToLibrary } from "@/server/templates/library/save-section-to-library";
import { loadPartialMap } from "@/server/templates/load-partial-map";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => makePdfBytes(["ZZ UX TEST"]) }));

type Grant = [string, "CREATE" | "READ" | "UPDATE" | "DELETE"];
const ALL = (["templates", "partials", "generation", "vault", "companies", "contacts", "catalog"] as const).flatMap((resource) => (["CREATE", "READ", "UPDATE", "DELETE"] as const).map((action): Grant => [resource, action]));
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: object[]) => ({ type: "doc", content });
const signature = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name"] } };
const section = (id: string, content: object[], attrs: Partial<SectionAttrs> = {}) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

describe("the section library (integration)", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = ALL) => {
    const user = await makeVaultUser("library-" + label, grants);
    created.push(user.workspaceId);
    return user;
  };
  type Person = Awaited<ReturnType<typeof person>>;
  const stored = (id: string) => db.templatePartial.findUniqueOrThrow({ where: { id } });
  const template = async (user: Person, contentJson: object, name = "ZZ UX TEST Resolution") => (await createTemplate(user.ctx, { name, category: "RESOLUTION", pageSize: "A4", contentJson })).value;
  const print = async (user: Person, contentJson: unknown) => {
    const partials = [...(await loadPartialMap(user.ctx, (await db.templatePartial.findMany({ where: { workspaceId: user.workspaceId } })).map((one) => one.name)))].map(([name, contentJson]) => ({ name, contentJson }));
    return renderTemplateHtml({ contentJson, data: { today: "26 Dec 2026", company: { name: "ZZ UX TEST Kopi" } }, partials });
  };

  it("adds a section with its kind and start, and lists it with where it is used", async () => {
    const user = await person("add");
    const bank = await createLibrarySection(user.ctx, { name: " ZZ Bank account ", category: "RESOLUTION", wording: "that an account be opened.\n\nthat {{company.name}} signs.", use: "off" });
    const scope = await createLibrarySection(user.ctx, { name: "ZZ Accounts", category: "AGREEMENT", wording: "", use: "required" });
    const plain = await createLibrarySection(user.ctx, { name: "ZZ Note", category: "OTHER", wording: "Kept here.", use: "on" });
    // Its heading stands beside its wording, so that it prints once wherever the section goes.
    expect(await stored(bank.id)).toMatchObject({ header: "ZZ BANK ACCOUNT", content: expect.not.stringContaining("ZZ BANK ACCOUNT") });
    expect((await stored(bank.id)).content).toMatch(/that an account be opened\..*that \{\{company\.name\}\} signs\./s);
    // Nothing is stored for what its kind starts with anyway.
    expect([(await stored(bank.id)).settings, (await stored(scope.id)).settings, (await stored(plain.id)).settings]).toEqual([{ use: "off" }, { use: "required" }, null]);
    const list = await listLibrarySections(user.ctx);
    expect(list.map((one) => [one.label, one.kind, one.settings.use, one.settings.numbered, one.version])).toEqual([["ZZ Accounts", "scope", "required", false, 1], ["ZZ Bank account", "resolution", "off", true, 1], ["ZZ Note", "ordinary", "on", false, 1]]);
    const made = await template(user, doc(librarySectionNode(list[1]!, "s1")));
    const family = await db.serviceFamily.create({ data: { workspaceId: user.workspaceId, code: "zz", name: "ZZ family" } });
    await db.serviceVariant.create({ data: { workspaceId: user.workspaceId, familyId: family.id, code: "zz", name: "ZZ Accounting", serviceCadence: "ONE_TIME", sowPartialId: scope.id } });
    const users = await listSectionUsers(user.ctx);
    expect(users.get(bank.id)).toEqual({ count: 1, templates: [{ id: made.id, name: made.name }], serviceCount: 0, services: [] });
    expect(users.get(scope.id)).toEqual({ count: 0, templates: [], serviceCount: 1, services: ["ZZ Accounting"] });
    expect(users.has(plain.id)).toBe(false);
    await expect(createLibrarySection(user.ctx, { name: "  ", category: "OTHER", use: "on" })).rejects.toThrow("Give the section a name.");
  });

  it("does not name templates to someone who may not read them, but says how many there are", async () => {
    const user = await person("names", [["partials", "READ"], ["partials", "CREATE"], ["templates", "CREATE"]]);
    const { id, name } = await createLibrarySection(user.ctx, { name: "ZZ Note", category: "OTHER", wording: "Kept.", use: "on" });
    await template(user, doc(para("{{> " + name + "}}")));
    expect((await listSectionUsers(user.ctx)).get(id)).toEqual({ count: 1, templates: [], serviceCount: 0, services: [] });
  });

  it("keeps the heading and start of a section through a draft, a publish that names neither, and a restore", async () => {
    const user = await person("settings");
    const base = { name: "zz_note", displayName: "ZZ Note", category: "OTHER" };
    const { id } = (await createPartial(user.ctx, { ...base, header: "ZZ HEAD", settings: { use: "off", pageBreakBefore: true }, contentJson: doc(para("One")) })).value;
    await savePartialDraft(user.ctx, id, { ...base, contentJson: doc(para("Two")) });
    expect(await db.templatePartialDraft.findFirstOrThrow({ where: { partialId: id } })).toMatchObject({ header: null, settings: null });
    await updatePartial(user.ctx, id, base);
    expect(await stored(id)).toMatchObject({ version: 2, header: "ZZ HEAD", settings: { use: "off", pageBreakBefore: true }, content: expect.stringContaining("Two") });
    // A draft that takes both away does so at the publish, not before.
    await savePartialDraft(user.ctx, id, { ...base, header: "", settings: { use: "on" } });
    expect(await stored(id)).toMatchObject({ header: "ZZ HEAD", settings: { use: "off" } });
    await updatePartial(user.ctx, id, base);
    expect(await stored(id)).toMatchObject({ version: 3, header: null, settings: null });
    await restorePartialVersion(user.ctx, { partialId: id, version: 2 });
    expect(await stored(id)).toMatchObject({ version: 4, header: "ZZ HEAD", settings: { use: "off", pageBreakBefore: true } });
    const versions = await db.templatePartialVersion.findMany({ where: { partialId: id }, orderBy: { version: "asc" }, select: { header: true, settings: true } });
    expect(versions.map((row) => [row.header, row.settings])).toEqual([["ZZ HEAD", { use: "off", pageBreakBefore: true }], ["ZZ HEAD", { use: "off", pageBreakBefore: true }], [null, null], ["ZZ HEAD", { use: "off", pageBreakBefore: true }]]);
  });

  it("takes a signature block, and still refuses a section, a link to one and an agreement", async () => {
    const user = await person("sign");
    const base = { name: "zz_sign", displayName: "ZZ Sign", category: "OTHER" };
    const { id } = (await createPartial(user.ctx, { ...base, contentJson: doc(para("Signed"), signature) })).value;
    expect((await stored(id)).contentJson).toEqual(doc(para("Signed"), signature));
    const refs = { type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId: "s1" } }] };
    for (const bad of [section("s1", [para("ZZ")]), refs, { type: "oakAgreement", attrs: {} }]) {
      await expect(updatePartial(user.ctx, id, { ...base, contentJson: doc(para("ZZ"), bad) })).rejects.toBeInstanceOf(ValidationError);
    }
    await expect(updatePartial(user.ctx, id, { ...base, contentJson: doc({ ...signature, attrs: { role: "ZZ", fields: [] } }) })).rejects.toBeInstanceOf(ValidationError);
  });

  it("one that a template prints through another section cannot be archived or get another name", async () => {
    const user = await person("nested");
    const inner = (await createPartial(user.ctx, { name: "zz_small", displayName: "ZZ Small", category: "OTHER", contentJson: doc(para("ZZ small")) })).value;
    await createPartial(user.ctx, { name: "zz_big", displayName: "ZZ Big", category: "OTHER", contentJson: doc(para("{{> zz_small}}")) });
    await template(user, doc(section("s1", [para("{{> zz_big}}")])));
    await expect(archivePartial(user.ctx, inner.id)).rejects.toBeInstanceOf(ConflictError);
    await expect(updatePartial(user.ctx, inner.id, { name: "zz_smaller", category: "OTHER" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("puts a section of a template in the library, and the template prints the same with the link", async () => {
    const user = await person("save");
    const one = section("s1", [para("ZZ BANK"), para("that {{company.name}} opens one."), signature], { title: "ZZ Bank", numbered: true, numberStop: true, pageBreakBefore: true, use: "off", rule: { field: "nominee", op: "truthy" } });
    const whole = (block: object) => doc(para("ZZ"), block, section("s2", [para("Next")], { numbered: true }));
    const made = await template(user, whole({ ...one, attrs: { ...one.attrs, use: "required" } }));
    const saved = await saveSectionToLibrary(user.ctx, { templateId: made.id, section: one });
    expect(await stored(saved.id)).toMatchObject({ displayName: "ZZ Bank", category: "RESOLUTION", settings: { use: "off", pageBreakBefore: true }, version: 1 });
    // The template is not saved by it.
    expect((await db.documentTemplate.findUniqueOrThrow({ where: { id: made.id } })).version).toBe(1);
    const linked = whole({ ...one, attrs: { ...one.attrs, use: "required" }, content: saved.content });
    expect(await print(user, linked)).toBe(await print(user, made.contentJson));
    // The library gives another template the same settings, without the rule.
    const { rule: _rule, ...attrs } = one.attrs;
    expect(librarySectionNode((await listLibrarySections(user.ctx))[0]!, "s1")).toEqual({ ...one, attrs: { ...attrs, rule: null }, content: saved.content });
    const refuse = (content: object[], user2 = user) => expect(saveSectionToLibrary(user2.ctx, { templateId: made.id, section: section("s3", content) })).rejects;
    await refuse(saved.content).toThrow("It is in the library already.");
    await refuse([{ type: "paragraph" }]).toThrow("It has no text to share.");
    await refuse([{ type: "paragraph", content: [{ type: "oakRef", attrs: { sectionId: "s2" } }] }]).toThrow("refers to another section");
    await refuse([para("{{#each officers as officer}}")]).toThrow("a repeat that does not end in it");
    await refuse([para("ZZ")], await person("save-reader", [["templates", "READ"], ["templates", "UPDATE"], ["partials", "READ"]])).toBeInstanceOf(PermissionError);
  });

  it("a publish reaches the templates, keeps their own start, and changes no document already made", async () => {
    const user = await person("publish");
    const base = { name: "zz_terms", displayName: "ZZ Terms", category: "OTHER" };
    const { id } = (await createPartial(user.ctx, { ...base, contentJson: doc(para("Old terms for {{company.name}}."), signature) })).value;
    const [entry] = await listLibrarySections(user.ctx);
    const node = librarySectionNode(entry!, "s1");
    const made = await template(user, doc({ ...node, attrs: { ...node.attrs, use: "required" } }));
    const started = await startGenerationBatch(user.ctx, { templateIds: [made.id], companyIds: [user.company.id], masterValues: {} } as Parameters<typeof startGenerationBatch>[1]);
    const again = await startGenerationBatch(user.ctx, { templateIds: [made.id], companyIds: [user.company.id], masterValues: {} } as Parameters<typeof startGenerationBatch>[1]);
    for (const batch of [started, again]) expect(await generateBatchItem(user.ctx, { batchId: batch.batchId, itemId: batch.items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
    await finaliseGeneratedDocument(user.ctx, { documentId: started.items[0]!.documentId });
    const documents = async () => JSON.stringify([await db.generatedDocument.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { id: "asc" } }), await db.generatedDocumentVersion.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { id: "asc" } })]);
    const before = await documents();
    expect(before).toContain("Old terms for");
    await updatePartial(user.ctx, id, { ...base, displayName: "ZZ Renamed", category: "RESOLUTION", settings: { use: "off" }, contentJson: doc(para("New terms.")) }, { version: 1, draftSavedAt: null });
    expect(await documents()).toBe(before);
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: made.id } });
    expect(after).toEqual(await db.documentTemplate.findUniqueOrThrow({ where: { id: made.id } }));
    expect([after.version, JSON.stringify(after.contentJson)]).toEqual([1, JSON.stringify(made.contentJson)]);
    expect(await print(user, after.contentJson)).toContain("New terms.");
    await expect(updatePartial(user.ctx, id, base, { version: 1, draftSavedAt: null })).rejects.toBeInstanceOf(ConflictError);
    // The template saves as always with the new wording in it.
    await updateTemplate(user.ctx, made.id, { name: made.name, category: "RESOLUTION", pageSize: "A4" }, 1);
  });
});
