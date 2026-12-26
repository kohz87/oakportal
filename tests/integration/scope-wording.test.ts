// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import { listScopeProblems } from "@/server/agreements/list-scope-problems";
import { loadVariantSnapshot } from "@/server/agreements/load-variant-snapshot";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";

const W = wordSample();
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
let good: Awaited<ReturnType<typeof t.word>>;
beforeAll(async () => {
  t = await makeScopeFixture("scope-wording");
  good = await t.word(await W.file(W.text("ZZ Word scope wording") + W.p(W.run("For ") + W.field("service.variantName") + W.run(", ") + W.field("service.fields.visits") + W.run(" visits from ") + W.field("service.startDate")) + W.table([W.row([W.text("ZZ Cell")])])));
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

// What the page shows for one agreement: the letter as it would be made, or why it cannot be.
async function shown(agreementId: string) {
  const { documents, problems } = await t.open(agreementId);
  return { html: documents[0] ? renderLiveHtml(documents[0].live) : "", problems: problems.map((one) => one.message) };
}

describe("the wording of a scope of work in a letter (integration)", () => {
  it("A: prints the agreement's good copy, although the section in Setup is a Word file", async () => {
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: good });
    const { id } = await t.agreement(scope.id, ["<p>ZZ Agreed wording for {{service.variantName}}.</p>"]);
    const { html, problems } = await shown(id);
    expect(problems).toEqual([]);
    expect(html).toContain("ZZ Agreed wording for ZZ Service 1.");
  });

  it("B: prints the Word version the agreement points to, whichever stub its copy is, filled in for its service", async () => {
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: good });
    const pin = { partialId: scope.id, version: 1, sha256: good.oakDoc.sha256, storageKey: good.oakDoc.storageKey, nested: [] };
    const { id, items } = await t.agreement(scope.id, [t.RECORD_STUB, t.pinnedStub(pin)]);
    const { html, problems } = await shown(id);
    expect(problems).toEqual([]);
    expect(html.match(/ZZ Word scope wording/g)).toHaveLength(2);
    expect(html).toContain("For ZZ Service 1, four visits from 1 Dec 2026");
    expect(html).toContain("For ZZ Service 2, four visits");
    expect(html.match(/ZZ Cell/g)).toHaveLength(2);
    expect(html).not.toMatch(/partial/i);
    // The agreement is only read.
    expect(await db.serviceAgreementItem.findMany({ where: { agreementId: id }, orderBy: { displayOrder: "asc" }, select: { partialContentSnapshot: true } })).toEqual(items.map(({ partialContentSnapshot }) => ({ partialContentSnapshot })));
  });

  it("B: still prints the Word version after the section was converted or written anew in Setup", async () => {
    const scope = await t.scope({ content: "<p>ZZ Newer wording</p>", contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ Newer wording" }] }] }, version: 2 });
    await db.templatePartialVersion.create({ data: { workspaceId: t.workspaceId, partialId: scope.id, version: 1, name: scope.name, category: "AGREEMENT", content: t.RECORD_STUB, contentJson: good, reason: "before_history" } });
    const pin = { partialId: scope.id, version: 1, sha256: good.oakDoc.sha256, storageKey: good.oakDoc.storageKey, nested: [] };
    for (const copy of [t.RECORD_STUB, t.pinnedStub(pin)]) {
      const { html, problems } = await shown((await t.agreement(scope.id, [copy])).id);
      expect(problems).toEqual([]);
      expect(html).toContain("ZZ Word scope wording");
      expect(html).not.toContain("ZZ Newer");
    }
  });

  it("offers the wording Setup has now when the agreed Word file is missing, says how much later it is, and takes it only when told", async () => {
    const lost = await t.word(await W.file(W.text("ZZ Lost for good")), false);
    const scope = await t.scope({ content: "<p>ZZ Newer for {{service.variantName}}</p>", contentJson: { type: "doc", content: [] }, version: 5 });
    const past = { workspaceId: t.workspaceId, partialId: scope.id, name: scope.name, category: "AGREEMENT" as const, reason: "published" };
    await db.templatePartialVersion.create({ data: { ...past, version: 2, content: t.RECORD_STUB, contentJson: lost, createdAt: new Date("2026-08-01T04:00:00Z") } });
    await db.templatePartialVersion.create({ data: { ...past, version: 5, content: scope.content, createdAt: new Date("2026-12-03T04:00:00Z") } });
    const { id, items } = await t.agreement(scope.id, [t.RECORD_STUB, "<p>ZZ Good copy</p>"], 2);
    const before = await shown(id);
    expect(before.html).toBe("");
    expect(before.problems).toEqual(["The scope of work for ZZ Service 1 can't be printed. Its Word file has not been brought over from Oakcloud. Setup has a later wording: open the agreement in Money › Agreements to see it and use it."]);
    const [problem, ...others] = await listScopeProblems(t.ctx, id);
    expect(others).toEqual([]);
    expect(problem).toMatchObject({ itemId: items[0]!.id, service: "ZZ Service 1", sectionId: scope.id, offer: { version: 5 } });
    expect(problem!.offer!.age).toBe("The agreement has version 2, published 1 Aug 2026. Setup has version 5, published 3 Dec 2026: 124 days later.");
    expect(problem!.offer!.html).toContain("ZZ Newer for ZZ Service 1");

    const take = (itemId: string, seenVersion: number, ctx = t.ctx) => takeCurrentScope(ctx, { agreementId: id, itemId, seenVersion });
    await expect(take(items[0]!.id, 4)).rejects.toBeInstanceOf(ConflictError);
    await expect(take(items[1]!.id, 5)).rejects.toThrow("can be printed as it was agreed");
    await expect(take(items[0]!.id, 5, { ...t.ctx, actor: "agent", channel: "mcp" })).rejects.toBeInstanceOf(PermissionError);
    expect((await shown(id)).html).toBe("");

    await take(items[0]!.id, 5);
    const after = await shown(id);
    expect(after.problems).toEqual([]);
    expect(after.html).toContain("ZZ Newer for ZZ Service 1");
    expect(after.html).toContain("ZZ Good copy");
    expect(await listScopeProblems(t.ctx, id)).toEqual([]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, resourceId: id, action: "SERVICE_AGREEMENT_SCOPE_CHANGED" } });
    expect(audit).toMatchObject({ before: { partialVersion: 2 }, after: { partialVersion: 5 } });
  });

  it("offers nothing when Setup has nothing that prints either, and says what is wrong for each service", async () => {
    const lost = await t.word(await W.file(W.text("ZZ Lost too")), false);
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: lost });
    const { copy } = await t.written("ZZ {{#if service.endDate}}x{{/if}}");
    const { id } = await t.agreement(scope.id, [t.RECORD_STUB, copy]);
    const { problems } = await shown(id);
    expect(problems[0]).toContain("for ZZ Service 1 can't be printed. Its Word file has not been brought over");
    expect(problems[0]).toContain("for ZZ Service 2 can't be printed. Its wording holds a condition");
    expect((await listScopeProblems(t.ctx, id)).map(({ offer }) => offer)).toEqual([null, null]);
  });

  it("stops for the code of another section, as the text is saved", async () => {
    for (const line of ["{{> zz-inner}}", "ZZ A {{> zz-inner}} B", "ZZ {{ > zz-inner }}"]) {
      const { scope, copy } = await t.written("ZZ A", line);
      expect(copy).toContain("&gt;");
      const { html, problems } = await shown((await t.agreement(scope.id, [copy])).id);
      expect([html, problems.join()]).toEqual(["", expect.stringContaining("names another section")]);
    }
  });

  it("does not stop a letter that prints only fees or companies, or has its services switched off, while the agreement's page still says what is missing", async () => {
    const lost = await t.word(await W.file(W.text("ZZ Lost, no matter")), false);
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: lost });
    const blank = await t.written("");
    const { id } = await t.agreement(scope.id, [t.RECORD_STUB, blank.copy]);
    try {
      for (const [parts, isOff] of [[["fees"]], [["companies"]], [["fees", "companies"]], [["services"], true]] as [("services" | "fees" | "companies")[], boolean?][]) {
        await t.setLetter(parts, isOff);
        const { html, problems } = await shown(id);
        expect([parts, problems]).toEqual([parts, []]);
        expect(html).toContain("ZZ Letter");
        expect(html).not.toMatch(/partial|\{\{/i);
      }
      expect((await listScopeProblems(t.ctx, id)).map(({ service }) => service)).toEqual(["ZZ Service 1", "ZZ Service 2"]);
      await t.setLetter(["fees", "services"]);
      expect((await shown(id)).problems[0]).toContain("for ZZ Service 1 can't be printed");
    } finally {
      await t.setLetter(["services"]);
    }
  });

  it("puts the wording itself on a new agreement, not the notice, when its scope is a Word file", async () => {
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: good });
    const { partialContent } = await loadVariantSnapshot(t.ctx, t.variant.id);
    expect(partialContent).toContain("ZZ Word scope wording");
    // One that cannot be read keeps its notice, so that the letter stops and says why.
    await db.templatePartial.update({ where: { id: scope.id }, data: { content: "<p>ZZ Leftover</p>", contentJson: await t.word(await W.file(W.text("ZZ Gone")), false) } });
    expect(findWordNotice((await loadVariantSnapshot(t.ctx, t.variant.id)).partialContent)).toBe("all");
  });
});
