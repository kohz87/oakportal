// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { loadResolutionClauses } from "@/server/generation/resolutions/load-resolution-clauses";
import { savePartialDraft } from "@/server/templates/save-partial-draft";
import { listPartialVersions } from "@/server/templates/versions/list-partial-versions";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { convertAllWordSections } from "@/server/templates/word-section/convert-all-word-sections";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { makeVaultUser } from "./helpers/make-vault-user";

const W = wordSample();
const made: string[] = [];
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  t = await fixture("convert-sections");
});
afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});
async function fixture(label: string) {
  const one = await makeScopeFixture(label);
  made.push(one.workspaceId);
  return one;
}
const row = (id: string) => db.templatePartial.findUniqueOrThrow({ where: { id } });
const section = async (one: typeof t, name: string, contentJson: Prisma.InputJsonValue, more: object = {}) =>
  db.templatePartial.create({ data: { workspaceId: one.workspaceId, name, displayName: "ZZ UX TEST " + name, category: "OTHER", content: one.RECORD_STUB, contentJson, createdById: one.userId, ...more } });

describe("Convert a section that is still a Word file (integration)", () => {
  it("makes a new version in Oakportal's format, keeps the Word one, prints the same, and restoring undoes it", async () => {
    const word = await t.word(await W.file(W.text("ZZ Scope of ") + W.p(W.field("service.variantName")) + W.table([W.row([W.text("ZZ Yearly"), W.text("ZZ Four visits")])])));
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: word, version: 3 });
    const { id: agreementId, items } = await t.agreement(scope.id, [t.RECORD_STUB], 3);
    const letter = async () => renderLiveHtml((await t.open(agreementId)).documents[0]!.live);
    const before = await letter();
    expect(before).toContain("ZZ Four visits");

    expect(await convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 3 })).toMatchObject({ id: scope.id, version: 4 });
    const after = await row(scope.id);
    expect(after).toMatchObject({ name: scope.name, displayName: scope.displayName, category: "AGREEMENT", version: 4, contentJson: { type: "doc" } });
    expect(after.content).toContain("{{service.variantName}}");
    expect((await listPartialVersions(t.ctx, scope.id)).map(({ version, reason }) => [version, reason])).toEqual([[4, "converted"], [3, "before_history"]]);
    expect(await letter()).toBe(before);
    expect((await db.serviceAgreementItem.findUniqueOrThrow({ where: { id: items[0]!.id } })).partialContentSnapshot).toBe(t.RECORD_STUB);

    expect(await restorePartialVersion(t.ctx, { partialId: scope.id, version: 3, seenVersion: 4 })).toEqual({ version: 5 });
    expect((await row(scope.id)).contentJson).toEqual(word);
    expect(await letter()).toBe(before);
  });

  it("gives a resolution the same text and questions it had from the Word file", async () => {
    const word = await t.word(await W.file(W.p(W.run("RESOLVED that ") + W.field("custom.bank") + W.run(" be told by ") + W.field("company.name"))));
    const { id } = await section(t, "zz-bank", word, { category: "RESOLUTION", placeholders: [{ key: "bank", source: "custom", label: "ZZ Which bank", valueType: "text" }] });
    const clause = async () => (await loadResolutionClauses(t.ctx, [id])).get(id)!;
    const before = await clause();
    await convertWordSection(t.ctx, { sectionId: id, seenVersion: 1 });
    const after = await clause();
    expect(after.problem).toBeUndefined();
    expect(after.doc!.content).toEqual(before.doc!.content);
    expect(after.placeholders).toEqual(before.placeholders);
    expect(JSON.stringify(after.placeholders)).toContain("ZZ Which bank");
  });

  it("changes nothing and says why when something would be lost", async () => {
    const say = W.text("ZZ Wording");
    const cases: [string, string, boolean?][] = [
      [say + W.p("<w:r><w:drawing/></w:r>"), "a picture"],
      [say + W.when("ZZ", W.text("ZZ Then")), "a condition"],
      [say + W.repeat("repeat.directors", W.p(W.field("director.name"))), "repeats"],
      [say + W.control("oakdoc.signature.client", W.text("ZZ Sign")), "a place to sign"],
      [say + W.control("oakdoc.partial:zz", W.text("[Partial: ZZ Fees]")), "another Word section, “ZZ Fees”"],
      [say, "has not been brought over", true],
    ];
    for (const [body, reason, isLost] of cases) {
      const { id } = await section(t, "zz-kept-" + reason.replace(/\W/g, "").toLowerCase(), await t.word(await W.file(body, { ZZ: { field: "company.uen", operator: "truthy" } }), !isLost));
      const before = await row(id);
      await expect(convertWordSection(t.ctx, { sectionId: id, seenVersion: 1 })).rejects.toThrow(reason);
      expect(await row(id)).toEqual(before);
      expect(await listPartialVersions(t.ctx, id)).toEqual([]);
    }
  });

  it("lets a section ask for any field, but a scope of work only for those of its service", async () => {
    const word = await t.word(await W.file(W.p(W.field("company.name")) + W.text("ZZ")));
    const plain = await section(t, "zz-plain", word);
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: word });
    expect((await convertWordSection(t.ctx, { sectionId: plain.id, seenVersion: 1 })).version).toBe(2);
    await expect(convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 })).rejects.toThrow("details of its own service");
  });

  it("is refused on a page out of date, twice, to agents, readers and other workspaces", async () => {
    const { id } = await section(t, "zz-guards", await t.word(await W.file(W.text("ZZ Guarded"))));
    const convert = (ctx: typeof t.ctx, seenVersion = 1) => convertWordSection(ctx, { sectionId: id, seenVersion });
    const reader = await makeVaultUser("convert-reader", [["partials", "READ"]]);
    const outsider = await makeVaultUser("convert-outsider", [["partials", "UPDATE"], ["partials", "READ"]]);
    made.push(reader.workspaceId, outsider.workspaceId);
    await expect(convert(t.ctx, 2)).rejects.toBeInstanceOf(ConflictError);
    await expect(convert({ ...t.ctx, actor: "agent", channel: "mcp" })).rejects.toBeInstanceOf(PermissionError);
    await expect(convert(reader.ctx)).rejects.toBeInstanceOf(PermissionError);
    await expect(convert(outsider.ctx)).rejects.toBeInstanceOf(NotFoundError);
    const both = await Promise.allSettled([convert(t.ctx), convert(t.ctx)]);
    expect(both.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
    await expect(convert(t.ctx, 2)).rejects.toBeInstanceOf(ValidationError);
    expect((await row(id)).version).toBe(2);
  });

  it("converts all it can in one go, says why for each other one, and leaves drafts, texts and the recycle bin alone", async () => {
    const all = await fixture("convert-all");
    const good = async (words: string) => all.word(await W.file(W.text(words)));
    const one = await section(all, "zz-a", await good("ZZ One"));
    const lost = await section(all, "zz-b", await all.word(await W.file(W.text("ZZ Lost")), false));
    const damaged = await section(all, "zz-c", await all.word(new TextEncoder().encode("ZZ no Word file")));
    const drafted = await section(all, "zz-d", await good("ZZ Drafted"));
    const text = await section(all, "zz-e", { type: "doc", content: [] }, { content: "<p>ZZ</p>" });
    const binned = await section(all, "zz-f", await good("ZZ Binned"), { deletedAt: new Date() });
    await savePartialDraft(all.ctx, drafted.id, { name: "zz-d", category: "OTHER", contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ My draft" }] }] } });
    const list = await convertAllWordSections(all.ctx);
    expect(list.map(({ id, name, problem }) => [id, name, problem === null])).toEqual([
      [one.id, "ZZ UX TEST zz-a", true],
      [lost.id, "ZZ UX TEST zz-b", false],
      [damaged.id, "ZZ UX TEST zz-c", false],
      [drafted.id, "ZZ UX TEST zz-d", true],
    ]);
    expect(list[1]!.problem).toContain("brought over");
    expect(list[2]!.problem).toContain("cannot be read");
    expect(await Promise.all([one, lost, drafted, text, binned].map(async ({ id }) => (await row(id)).version))).toEqual([2, 1, 2, 1, 1]);
    expect(JSON.stringify(await db.templatePartialDraft.findMany({ where: { partialId: drafted.id } }))).toContain("ZZ My draft");
    expect((await convertAllWordSections(all.ctx)).map(({ id }) => id)).toEqual([lost.id, damaged.id]);
  });

  it("counts a section as converted when a colleague converted it a moment before", async () => {
    const both = await fixture("convert-twice");
    for (let n = 0; n < 12; n++) await section(both, "zz-" + n, await both.word(await W.file(W.text("ZZ Many " + n))));
    const lists = await Promise.all([convertAllWordSections(both.ctx), convertAllWordSections(both.ctx)]);
    expect(lists.map((list) => list.length)).toEqual([12, 12]);
    expect(lists.flat().map(({ problem }) => problem)).toEqual(Array(24).fill(null));
    expect(await db.templatePartial.count({ where: { workspaceId: both.workspaceId, version: 2 } })).toBe(12);
  });
});
