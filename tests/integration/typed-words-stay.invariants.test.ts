// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { copyOwner } from "@/lib/live-doc/people/copy-owner";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createTemplate } from "@/server/templates/create-template";
import { keepAsOwn } from "../../src/app/(staff)/documents/generate/_lib/keep-as-own";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeRole } from "./helpers/make-role";
import { makeSetupPage } from "./helpers/make-setup-page";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId: string;
let noLibrary: ReturnType<typeof personCtx>;
let rows: Awaited<ReturnType<typeof db.templatePartial.findMany>>;
const NAMES = ["zz-bank", "zz-people"] as const;
const IDS = ["here-bank", "here-people"];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("typed-words-stay");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
  const people = await t.clause("zz-people", "", "I, {{director.name}}, agree.");
  await db.templatePartial.update({ where: { id: people.id }, data: { header: null, settings: { repeat: "directors" } } });
  templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Words", category: "OTHER", pageSize: "A4", contentJson: { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("last", { use: "required" }, line("Dated {{resolution.date}}."))] } })).value.id;
  const grants = await db.rolePermission.findMany({ where: { roleId: t.ctx.roleId! } });
  const role = await makeRole(t.workspaceId, grants.filter(({ resource }) => resource !== "partials").map(({ resource, action }) => [resource, action]));
  noLibrary = personCtx(t.userId, t.workspaceId, role.id);
  rows = await db.templatePartial.findMany({ where: { workspaceId: t.workspaceId, name: { in: [...NAMES] } } });
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const VALUES = { masterValues: { "resolution.date": "2026-12-25", "custom.bankName": "ZZ Bank", "custom.newOffice": "ZZ Office" } };
const library = async (name: string, data: Prisma.TemplatePartialUncheckedUpdateManyInput) => void (await db.templatePartial.updateMany({ where: { workspaceId: t.workspaceId, name }, data }));
// Everything as it was: also one that was purged.
const asItWas = async () => {
  await db.templatePartial.deleteMany({ where: { workspaceId: t.workspaceId, name: { in: [...NAMES] } } });
  await db.templatePartial.createMany({ data: rows as Prisma.TemplatePartialCreateManyInput[] });
};
// Types a line in the section, or in one person's copy of it, wherever it stands.
const typeIn = (live: LiveDocument, id: string, said: string, who: number): LiveDocument | null => {
  const copies = live.state.sectionOrder.filter((one) => one === id || copyOwner(live.state, one)?.pattern.attrs.id === id);
  const inText = live.doc.content!.filter((node) => copies.includes(String(node.attrs?.id)));
  if (inText.length === 0) return null;
  const at = inText[who % inText.length]!;
  return { ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node === at ? { ...node, content: [...node.content!, line(said)] } : node)) } };
};

const TEXTS = ["RESOLVED that an account be opened with {{custom.bankName}} on {{resolution.date}}.", "RESOLVED anew with {{custom.bankName}}.", "RESOLVED without a question.", "RESOLVED to move to {{custom.newOffice}}."];
const at = fc.nat(1);
const step = fc.oneof(
  { weight: 4, arbitrary: fc.record({ do: fc.constant("type" as const), at, n: fc.nat(5) }) },
  { weight: 2, arbitrary: fc.record({ do: fc.constantFrom("read" as const, "reload" as const), at, n: fc.constant(0) }) },
  { weight: 5, arbitrary: fc.record({ do: fc.constantFrom("rename" as const, "settings" as const, "words" as const, "bin" as const, "restore" as const, "purge" as const, "no right" as const, "right" as const), at, n: fc.nat(3) }) },
);

describe("words somebody typed in a section they added (integration)", () => {
  it("print, or are named and kept, in any order of typing, changes to the library, reading again and another window; and all are back once the library is as it was", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 2, maxLength: 9 }), async (steps) => {
        await asItWas();
        const page = makeSetupPage(t.ctx, t.company.id, templateId, VALUES);
        await page.read();
        await page.add([{ id: IDS[0]!, library: NAMES[0] }, { id: IDS[1]!, library: NAMES[1] }], ["open", ...IDS, "last"]);
        expect(baseSectionIds(page.live.state)).toEqual(["open", ...IDS, "last"]);
        const typed: { said: string; id: string }[] = [];
        const check = () => {
          for (const { said, id } of typed) {
            const isShown = JSON.stringify(page.live).includes(said);
            const told = page.company.problems.some(({ sectionId, message }) => sectionId === id && message.includes("“"));
            expect({ said, isShown: isShown || told }).toEqual({ said, isShown: true });
            // What the draft is written over with still has them.
            page.keep();
            expect({ said, isKept: JSON.stringify(page.state.wording).includes(said) }).toEqual({ said, isKept: true });
          }
        };
        for (const [i, { do: what, at: which, n }] of steps.entries()) {
          const [id, name] = [IDS[which]!, NAMES[which]!];
          if (what === "type") {
            const said = "ZZTYPED" + i + ".";
            const live = typeIn(page.live, id, said, n);
            if (live) {
              page.edit(live);
              typed.push({ said, id });
            }
          } else if (what === "rename") await library(name, { displayName: "ZZ renamed " + i });
          else if (what === "settings") await library(name, { settings: { ...(which === 1 && n < 3 ? { repeat: "directors" } : {}), numbered: n % 2 === 0, pageBreakBefore: n > 1, use: n === 1 ? "required" : "on" } });
          else if (what === "words") await library(name, { contentJson: { type: "doc", content: [line(which === 1 ? "I, {{director.name}}, say " + n + "." : TEXTS[n]!)] } as unknown as Prisma.InputJsonObject });
          else if (what === "bin") await library(name, { deletedAt: new Date() });
          else if (what === "restore") await library(name, { deletedAt: null });
          else if (what === "purge") await db.templatePartial.deleteMany({ where: { workspaceId: t.workspaceId, name } });
          else if (what === "no right") page.ctx = noLibrary;
          else if (what === "right") page.ctx = t.ctx;
          else if (what === "read") await page.read();
          else await page.reload();
          check();
        }
        await page.read();
        check();
        page.ctx = t.ctx;
        await asItWas();
        await page.reload();
        check();
        expect(page.company.problems).toEqual([]);
        for (const { said } of typed) expect(JSON.stringify(page.live)).toContain(said);
        if (page.one.lost) return;
        const { result, documentId } = await page.generate();
        expect(result).toMatchObject({ status: "GENERATED" });
        const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
        for (const { said } of typed) expect(content).toContain(said);
      }),
      { numRuns: 25 },
    );
  }, 300_000);

  it("a section that was switched off here and always prints now is on again, which is told once, and the page still opens", async () => {
    await asItWas();
    const page = makeSetupPage(t.ctx, t.company.id, templateId, VALUES);
    await page.read();
    await page.add([{ id: IDS[0]!, library: NAMES[0] }], ["open", IDS[0]!, "last"]);
    page.edit(typeIn(page.live, IDS[0]!, "ZZTYPED off.", 0)!);
    page.edit(switchLiveSection(page.live, IDS[0]!, false));
    expect(page.live.state.sections[IDS[0]!]!.on).toBe(false);
    await library(NAMES[0], { settings: { use: "required" } });
    await page.reload();
    expect(page.live.state.sections[IDS[0]!]).toMatchObject({ on: true, by: "required" });
    expect(JSON.stringify(page.live.doc)).toContain("ZZTYPED off.");
    expect(page.company.problems.map(({ message }) => message)).toEqual(["“ZZ zz-bank” was switched off here, but it always prints now. It is on again."]);
    await page.read();
    expect(JSON.stringify(page.state.sectionTicks)).not.toContain(IDS[0]!);
  });

  it("nothing of the library comes to somebody who may not read it by sending a section's name", async () => {
    await asItWas();
    const page = makeSetupPage(noLibrary, t.company.id, templateId, VALUES);
    await page.read();
    await page.add([{ id: IDS[0]!, library: NAMES[0] }], ["open", IDS[0]!, "last"]);
    expect(page.live.state.sectionOrder).toEqual(["open", "last"]);
    expect(JSON.stringify(page.company)).not.toContain("RESOLVED that an account");
    expect(page.company.problems.map(({ sectionId }) => sectionId)).toEqual([IDS[0]]);
    await expect(page.generate()).rejects.toThrow("You may not read the library");
  });

  it("whose library section was purged can stay as a section of this document alone, in its place, with its questions", async () => {
    await asItWas();
    const page = makeSetupPage(t.ctx, t.company.id, templateId, VALUES);
    await page.read();
    await page.add([{ id: IDS[0]!, library: NAMES[0] }], ["open", IDS[0]!, "last"]);
    page.edit(typeIn(page.live, IDS[0]!, "ZZTYPED to keep.", 0)!);
    const before = renderLiveHtml(page.live);
    await db.templatePartial.deleteMany({ where: { workspaceId: t.workspaceId, name: NAMES[0] } });
    await page.reload();
    expect(renderLiveHtml(page.live)).not.toContain("ZZTYPED");
    page.state = keepAsOwn(page.state, page.at, page.one.aside[0]!)!;
    await page.reload();
    expect(page.company.problems).toEqual([]);
    expect(renderLiveHtml(page.live)).toBe(before);
    expect((await page.generate()).result).toMatchObject({ status: "GENERATED" });
  });
});
