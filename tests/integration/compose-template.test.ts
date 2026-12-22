import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { templateHistoryVersions } from "@/app/(staff)/setup/_lib/template-history-versions";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { archivePartial } from "@/server/templates/archive-partial";
import { composeTemplate } from "@/server/templates/compose/compose-template";
import { getClauseWording } from "@/server/templates/compose/get-clause-wording";
import { listComposeSources } from "@/server/templates/compose/list-compose-sources";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { templatesUsingPartial } from "@/server/templates/templates-using-partial";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { listTemplateVersions } from "@/server/templates/versions/list-template-versions";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The new template's audit entry is the last write, so failing it is a failure after the clause and the source were written.
const audit = vi.hoisted(() => ({ failOn: null as string | null }));
vi.mock("@/lib/audit/write-audit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/audit/write-audit")>();
  return {
    ...real,
    writeAudit: async (...args: Parameters<typeof real.writeAudit>) => {
      if (audit.failOn !== null && args[2].summary.includes(audit.failOn)) throw new Error("ZZ made-up failure");
      return real.writeAudit(...args);
    },
  };
});

type Grant = [string, "CREATE" | "READ" | "UPDATE" | "DELETE"];
const ALL = (["templates", "partials"] as const).flatMap((resource) => (["CREATE", "READ", "UPDATE", "DELETE"] as const).map((action): Grant => [resource, action]));
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const refTo = (sectionId: string) => ({ type: "paragraph", content: [{ type: "text", text: "See " }, { type: "oakRef", attrs: { sectionId } }] });
const section = (id: string, content: object[], attrs: Partial<SectionAttrs> = {}) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const doc = (...content: object[]) => ({ type: "doc", content });
const own = (templateId: string, piece: number, version = 1) => ({ templateId, version, piece, mode: "own" as const });
const linked = (templateId: string, piece: number, version = 1) => ({ templateId, version, piece, mode: "linked" as const });

describe("a new template from picked sections (integration)", () => {
  const created: string[] = [];
  beforeEach(() => void (audit.failOn = null));
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = ALL) => {
    const user = await makeVaultUser("compose-" + label, grants);
    created.push(user.workspaceId);
    return user;
  };
  type Person = Awaited<ReturnType<typeof person>>;
  const template = async (user: Person, name: string, contentJson: object, pageSize = "A4") => (await createTemplate(user.ctx, { name, category: "RESOLUTION", pageSize, contentJson })).value.id;
  const clause = async (user: Person, name: string, ...content: object[]) => (await createPartial(user.ctx, { name, displayName: "ZZ " + name, category: "OTHER", contentJson: doc(...content) })).value.id;
  const row = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
  const sectionsOf = (stored: { contentJson: unknown }) => (stored.contentJson as { content: { attrs: SectionAttrs; content: object[] }[] }).content;
  const counts = async (user: Person) => Promise.all([db.documentTemplate.count({ where: { workspaceId: user.workspaceId } }), db.templatePartial.count({ where: { workspaceId: user.workspaceId } }), db.documentTemplateVersion.count({ where: { workspaceId: user.workspaceId } }), db.auditLog.count({ where: { workspaceId: user.workspaceId } })]);

  it("copies picked sections in order with new ids, repaired references and their question types, and notes where they came from", async () => {
    const user = await person("own");
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [refTo("s2"), refTo("s3"), para("{{bank}}")]), section("s2", [para("Two")], { rule: { field: "nominee", op: "equals", value: "Yes" }, numbered: true }), section("s3", [para("Three")])), "LETTER");
    const b = await template(user, "ZZ UX TEST B", doc(para("Whole {{venue}}")));
    await saveTemplateFieldTypes(user.ctx, { templateId: a, fields: [{ key: "bank", valueType: "choice", options: ["ZZ Bank"] }, { key: "nominee", valueType: "boolean", options: [] }] });
    const before = await row(a);
    const { id } = await composeTemplate(user.ctx, { name: " ZZ UX TEST new ", picks: [own(a, 1, 2), own(b, 0), own(a, 0, 2)], answers: [] });
    const made = await row(id);
    expect([made.name, made.version, made.pageSize, made.category, made.isActive]).toEqual(["ZZ UX TEST new", 1, "LETTER", "RESOLUTION", true]);
    const [two, whole, one] = sectionsOf(made);
    expect([two, whole, one].map((part) => [part!.attrs.title, part!.attrs.use])).toEqual([["ZZ s2", "on"], ["ZZ UX TEST B", "required"], ["ZZ s1", "on"]]);
    expect(two!.attrs).toEqual({ ...newSectionAttrs(two!.attrs.id, "ZZ s2", "on"), rule: { field: "nominee", op: "equals", value: "Yes" }, numbered: true });
    expect(new Set([two, whole, one].map((part) => part!.attrs.id)).size).toBe(3);
    expect(["s1", "s2", "s3"]).not.toContain(two!.attrs.id);
    // The reference to the picked section follows it; the other keeps an id nothing has, so it shows as a blank.
    expect(one!.content.slice(0, 2)).toEqual([refTo(two!.attrs.id), refTo("s3")]);
    expect(made.placeholders).toEqual([
      { type: "field", key: "nominee", sections: [], always: false, decides: [two!.attrs.id], valueType: "boolean", yesNo: true },
      { type: "field", key: "venue", sections: [whole!.attrs.id], always: false, decides: [] },
      { type: "field", key: "bank", sections: [one!.attrs.id], always: false, decides: [], valueType: "choice", options: ["ZZ Bank"] },
    ]);
    expect(await row(a)).toEqual(before);
    const versions = await listTemplateVersions(user.ctx, id);
    expect(versions[0]!.details).toMatchObject({ sources: expect.arrayContaining([{ templateId: a, name: "ZZ UX TEST A", version: 2, sections: 2 }]) });
    expect(templateHistoryVersions(versions)[0]!.what).toMatch(/^Made from sections of ZZ UX TEST [AB], ZZ UX TEST [AB]$/);
    // An own copy has nothing more to do with its source.
    await updateTemplate(user.ctx, a, { name: "ZZ UX TEST A", category: "RESOLUTION", pageSize: "A4", contentJson: doc(para("Changed")) });
    expect(await row(id)).toEqual(made);
  });

  it("links a standard clause or copies its wording; only the link follows a change", async () => {
    const user = await person("clause");
    await clause(user, "small", para("Small print"));
    const filing = await clause(user, "filing", para("File on {{filingDate}}"), para("{{> small}}"));
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [para("{{> filing}}")])));
    await saveTemplateFieldTypes(user.ctx, { templateId: a, fields: [{ key: "filingDate", valueType: "date", options: [] }] });
    const link = await row((await composeTemplate(user.ctx, { name: "ZZ link", picks: [linked(a, 0, 2)], answers: [] })).id);
    const copy = await row((await composeTemplate(user.ctx, { name: "ZZ copy", picks: [own(a, 0, 2)], answers: [] })).id);
    expect(sectionsOf(link)[0]!.content).toEqual([para("{{> filing}}")]);
    expect(sectionsOf(copy)[0]!.content).toEqual([para("File on {{filingDate}}"), para("{{> small}}")]);
    for (const made of [link, copy]) expect(made.placeholders).toMatchObject([{ key: "filingDate", valueType: "date", sections: [sectionsOf(made)[0]!.attrs.id] }]);
    expect((await row(a)).version).toBe(2);
    await updatePartial(user.ctx, filing, { name: "filing", displayName: "ZZ filing", category: "OTHER", contentJson: doc(para("New words")) });
    expect(await getClauseWording(user.ctx, "filing")).toEqual(doc(para("New words")));
    expect(await row(copy.id)).toEqual(copy);
    expect((await templatesUsingPartial(user.ctx, "filing")).map((one) => one.id).sort()).toEqual([a, link.id].sort());
  });

  it("makes a section a standard clause for its own template too, which keeps its questions and their types through the next save", async () => {
    const user = await person("share");
    await clause(user, "small", para("Small print"));
    const body = [para("Open an account with {{bank}}"), para("{{> small}}")];
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [para("One")]), section("s2", body, { title: "ZZ small" }), section("s3", [refTo("s2")])));
    await saveTemplateFieldTypes(user.ctx, { templateId: a, fields: [{ key: "bank", valueType: "choice", options: ["ZZ Bank"] }] });
    const before = await row(a);
    const { id } = await composeTemplate(user.ctx, { name: "ZZ new", picks: [linked(a, 1, 2)], answers: [] });
    const [source, made] = [await row(a), await row(id)];
    const made1 = await db.templatePartial.findFirstOrThrow({ where: { workspaceId: user.workspaceId, displayName: "ZZ small", name: { not: "small" } } });
    expect(made1).toMatchObject({ name: "zz-small", version: 1, contentJson: doc(...body) });
    expect(source.version).toBe(3);
    expect(sectionsOf(source)).toEqual([sectionsOf(before)[0], { ...sectionsOf(before)[1], content: [para("{{> zz-small}}")] }, sectionsOf(before)[2]]);
    expect(source.placeholders).toEqual(before.placeholders);
    expect(sectionsOf(made)[0]!.content).toEqual([para("{{> zz-small}}")]);
    expect(made.placeholders).toMatchObject([{ key: "bank", valueType: "choice", options: ["ZZ Bank"] }]);
    const [latest] = await listTemplateVersions(user.ctx, a);
    expect(latest).toMatchObject({ version: 3, reason: "shared" });
    const saved = await updateTemplate(user.ctx, a, { name: source.name, category: "RESOLUTION", pageSize: "A4" }, 3);
    expect(saved.value.placeholders).toEqual(before.placeholders);
    // The clause that now sits inside another clause still counts as used by both templates, so it can't be archived or renamed.
    const small = await db.templatePartial.findFirstOrThrow({ where: { workspaceId: user.workspaceId, name: "small" } });
    expect((await templatesUsingPartial(user.ctx, "small")).map((one) => one.id).sort()).toEqual([a, id].sort());
    await expect(archivePartial(user.ctx, small.id)).rejects.toThrow("This partial is used in ZZ UX TEST A, ZZ new.");
    await expect(updatePartial(user.ctx, small.id, { name: "smaller", category: "OTHER" })).rejects.toBeInstanceOf(ConflictError);
    // No audit entry holds wording.
    const entries = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId } });
    expect(entries.map((entry) => entry.action)).toContain("TEMPLATE_SECTIONS_SHARED");
    expect(JSON.stringify(entries)).not.toContain("Open an account");
  });

  it("stores all of a shared clause, its source and the new template, or nothing", async () => {
    const user = await person("atomic");
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [para("One")]), section("s2", [para("Two")])));
    const [before, had] = [await row(a), await counts(user)];
    audit.failOn = "from sections";
    await expect(composeTemplate(user.ctx, { name: "ZZ new", picks: [linked(a, 0), linked(a, 1)], answers: [] })).rejects.toThrow("ZZ made-up failure");
    audit.failOn = null;
    expect(await row(a)).toEqual(before);
    expect(await counts(user)).toEqual(had);
  });

  it("never skips a question that is asked in two ways, and takes the way that was chosen", async () => {
    const user = await person("clash");
    const text = doc(section("s1", [para("{{bank}}")]));
    const [a, b] = [await template(user, "ZZ UX TEST A", text), await template(user, "ZZ UX TEST B", text)];
    await saveTemplateFieldTypes(user.ctx, { templateId: b, fields: [{ key: "bank", valueType: "choice", options: ["ZZ Bank"] }] });
    const make = (answers: object[]) => composeTemplate(user.ctx, { name: "ZZ new", picks: [own(a, 0), own(b, 0, 2)], answers });
    await expect(make([])).rejects.toThrow("Choose how to ask “Bank”.");
    await expect(make([{ key: "bank", templateId: "nowhere" }])).rejects.toBeInstanceOf(ValidationError);
    expect((await row((await make([{ key: "bank", templateId: b }])).id)).placeholders).toMatchObject([{ key: "bank", valueType: "choice", options: ["ZZ Bank"] }]);
    expect((await row((await make([{ key: "bank", templateId: a }])).id)).placeholders).toMatchObject([{ key: "bank", valueType: "text" }]);
  });

  it("a switched off template gives a switched off one, and the page knows it before; sections of live ones only give a live one", async () => {
    const user = await person("inactive");
    const [on, off] = [await template(user, "ZZ UX TEST On", doc(section("s1", [para("One")]))), await template(user, "ZZ UX TEST Off", doc(section("s1", [para("Unchecked")])))];
    await db.documentTemplate.update({ where: { id: off }, data: { isActive: false } });
    expect((await listComposeSources(user.ctx)).map((one) => [one.name, one.active])).toEqual([["ZZ UX TEST Off", false], ["ZZ UX TEST On", true]]);
    const made = async (picks: object[]) => (await row((await composeTemplate(user.ctx, { name: "ZZ new", picks, answers: [] })).id)).isActive;
    expect(await made([own(on, 0), own(off, 0)])).toBe(false);
    expect(await made([own(on, 0)])).toBe(true);
  });

  it("director and resolution sections can be picked, and a choice keeps the words people read", async () => {
    const user = await person("repeats");
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [para("{{director.name}} of {{holder}}")], { repeat: "directors" }), section("s2", [para("{{resolution.heading}}")], { repeat: "resolutions" })));
    const options = [{ value: "a", label: "First" }, "Second"];
    await saveTemplateFieldTypes(user.ctx, { templateId: a, fields: [{ key: "holder", valueType: "choice", options }] });
    const { id } = await composeTemplate(user.ctx, { name: "ZZ new", picks: [own(a, 0, 2), own(a, 1, 2)], answers: [] });
    expect((await row(id)).placeholders).toMatchObject([{ key: "holder", valueType: "choice", options }, { key: "resolution.items" }]);
    const saved = await updateTemplate(user.ctx, id, { name: "ZZ new", category: "RESOLUTION", pageSize: "A4", contentJson: (await row(id)).contentJson });
    expect(saved.value.placeholders).toMatchObject([{ key: "holder", options }, { key: "resolution.items" }]);
  });

  it("keeps a question that another part's repeat uses as the name of its item", async () => {
    const user = await person("alias");
    const a = await template(user, "ZZ UX TEST A", doc(para("{{#each officers as nominee}}"), para("{{nominee.name}}"), para("{{/each}}")));
    const b = await template(user, "ZZ UX TEST B", doc(para("{{nominee.email}}")));
    const made = await composeTemplate(user.ctx, { name: "ZZ new", picks: [own(a, 0), own(b, 0)], answers: [] });
    expect((await row(made.id)).placeholders).toMatchObject([{ key: "nominee.email" }]);
  });

  it("refuses what the screen does not offer: stale pages, Word templates, repeats of a pick, references in a clause", async () => {
    const user = await person("refuse");
    const a = await template(user, "ZZ UX TEST A", doc(section("s1", [refTo("s2")]), section("s2", [para("Two")]), para("Loose")));
    const word = (await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", content: "", contentJson: { oakDoc: { storageKey: "zz", sha256: "0", fileName: "ZZ.docx", fileSize: 1, fieldTags: [], unsupportedTags: [], schemaVersion: 1 } }, createdById: user.userId } })).id;
    const had = await counts(user);
    const make = (picks: object[], name = "ZZ new") => composeTemplate(user.ctx, { name, picks, answers: [] });
    await expect(make([own(a, 1, 9)])).rejects.toThrow("“ZZ UX TEST A” was changed since you opened this page.");
    await expect(make([own(word, 0)])).rejects.toThrow("Convert it first.");
    await expect(make([own(a, 1), linked(a, 1)])).rejects.toThrow("picked twice");
    await expect(make([own(a, 7)])).rejects.toBeInstanceOf(ValidationError);
    await expect(make([linked(a, 0)])).rejects.toThrow("refers to another section");
    await expect(make([linked(a, 2)])).rejects.toThrow("Only a section can become a standard clause");
    await expect(make([])).rejects.toThrow("Pick at least one section.");
    await expect(make([own(a, 1)], " ")).rejects.toThrow("Give the template a name.");
    expect(await counts(user)).toEqual(had);
    const sources = await listComposeSources(user.ctx);
    expect(sources.map((one) => [one.name, one.word, one.pieces.length])).toEqual([["ZZ UX TEST A", false, 3], ["ZZ UX TEST Word", true, 0]]);
  });

  it("is for people with the right permissions, inside their own workspace", async () => {
    const owner = await person("owner");
    const a = await template(owner, "ZZ UX TEST A", doc(section("s1", [para("One")])));
    const make = (ctx: Person["ctx"], pick: object = own(a, 0)) => composeTemplate(ctx, { name: "ZZ new", picks: [pick], answers: [] });
    const agent = { ...owner.ctx, actor: "agent" as const, channel: "mcp" as const };
    await expect(make(agent)).rejects.toBeInstanceOf(PermissionError);
    await expect(listComposeSources(agent)).rejects.toBeInstanceOf(PermissionError);
    const stranger = await person("stranger");
    await expect(make(stranger.ctx)).rejects.toBeInstanceOf(NotFoundError);
    expect(await listComposeSources(stranger.ctx)).toEqual([]);
    const reader = await person("reader", [["templates", "READ"]]);
    await expect(make(reader.ctx)).rejects.toBeInstanceOf(PermissionError);
    await expect(listComposeSources(reader.ctx)).rejects.toBeInstanceOf(PermissionError);
    // Without either of the two permissions a section can be copied, not shared.
    for (const missing of ["partials CREATE", "templates UPDATE"]) {
      const some = await person("some", ALL.filter((grant) => grant.join(" ") !== missing));
      const mine = await template(some, "ZZ UX TEST A", doc(section("s1", [para("One")])));
      await expect(make(some.ctx, linked(mine, 0))).rejects.toBeInstanceOf(PermissionError);
      expect((await row(mine)).version).toBe(1);
      await make(some.ctx, own(mine, 0));
    }
    const blind = await person("blind", [["templates", "UPDATE"]]);
    await expect(getClauseWording(blind.ctx, "zz")).rejects.toBeInstanceOf(PermissionError);
    await expect(getClauseWording(stranger.ctx, "zz")).rejects.toBeInstanceOf(NotFoundError);
  });
});
