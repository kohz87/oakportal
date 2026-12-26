// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { openPoints } from "@/lib/live-doc/open-points";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId: string;
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });

// The questions wording of the library may ask, what somebody answers, and how that prints.
const QUESTIONS = { "custom.bankName": ["ZZ Bank", "ZZ Bank"], "custom.branch": ["ZZ Raffles", "ZZ Raffles"], "resolution.date": ["2026-12-25", "25 Dec 2026"] } as const;
type Key = keyof typeof QUESTIONS;
const KEYS = Object.keys(QUESTIONS) as Key[];
// Of the library: one added to the document, one the template prints in a section of its own, and one it prints for each director.
const WHERE = { added: "zz-added", linked: "zz-linked", each: "zz-each" } as const;
type Where = keyof typeof WHERE;
const PLACES = Object.keys(WHERE) as Where[];
const wording = (where: Where, asks: readonly Key[], more = "") => ({ type: "doc", content: [line("Words of " + where + more + (where === "each" ? " by {{director.name}}." : ".")), ...asks.map((key) => line("It says {{" + key + "}} here."))] }) as unknown as Prisma.InputJsonObject;
const publish = (where: Where, asks: readonly Key[], more?: string) => db.templatePartial.updateMany({ where: { workspaceId: t.workspaceId, name: WHERE[where] }, data: { contentJson: wording(where, asks, more) } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("library-questions");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
  for (const where of PLACES) {
    const { id } = await t.clause(WHERE[where], "", "ZZ");
    await db.templatePartial.update({ where: { id }, data: { header: null, contentJson: wording(where, []) } });
  }
  const contentJson = { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("linked", {}, line("{{> zz-linked}}")), section("each", { repeat: "directors" }, line("{{> zz-each}}"))] };
  templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Questions", category: "OTHER", pageSize: "A4", contentJson })).value.id;
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const idOf = (live: LiveDocument, where: Where | "open") => String(live.doc.content!.find(({ attrs }) => String(attrs?.id).startsWith(where === "added" ? "here-" : where))!.attrs!.id);
const typeIn = (live: LiveDocument, where: Where | "open", said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs!.id === idOf(live, where) ? { ...node, content: [...node.content!, line(said)] } : node)) } });
const textOf = (node: TiptapNode, live: LiveDocument): string => (node.type === "text" ? node.text! : node.type === "oakField" ? (live.state.fields[String(node.attrs!.key)]?.value ?? "") : (node.content ?? []).map((one) => textOf(one, live)).join(node.type === "paragraph" ? "" : "\n"));

const asks = fc.subarray(KEYS);
const change = fc.record({ where: fc.constantFrom(...PLACES), then: asks, words: fc.boolean() });

async function start(before: Record<Where, readonly Key[]>, answered: readonly Key[], typed: readonly (Where | "open")[]) {
  for (const where of PLACES) await publish(where, before[where]);
  const page = makeSetupPage(t.ctx, t.company.id, templateId, { masterValues: Object.fromEntries(answered.map((key) => [key, QUESTIONS[key][0]])) });
  await page.read();
  await page.add([{ id: "here-1", library: WHERE.added }], ["open", "here-1", "linked", "each"]);
  for (const where of typed) page.edit(typeIn(page.live, where, "ZZTYPED in " + where + "."));
  return page;
}

describe("wording of the library that asks other questions than when somebody wrote in a draft (integration)", () => {
  // Counterexample found by the review: one question less set the whole draft aside, and going on dropped every typed word.
  it("sets no draft aside: every typed word and answer stays, what has no place any more is named, and the document can be made", async () => {
    await fc.assert(
      fc.asyncProperty(fc.record({ added: asks, linked: asks, each: asks }), asks, fc.subarray(["open", ...PLACES] as const, { minLength: 1 }), fc.array(change, { minLength: 1, maxLength: 3 }), fc.boolean(), async (before, answered, typed, changes, isReload) => {
        const page = await start(before, answered, typed);
        const now = { ...before };
        for (const { where, then, words } of changes) {
          await publish(where, then, words ? " anew" : "");
          now[where] = then;
          await (isReload ? page.reload() : page.read());
          expect(page.one.lost).toBe(false);
        }
        const text = textOf(page.live.doc, page.live);
        for (const where of typed) expect(text).toContain("ZZTYPED in " + where + ".");
        const told = page.company.problems.map(({ message }) => message).join("\n");
        const isAsked = (key: Key) => PLACES.some((where) => now[where].includes(key));
        // The section somebody typed in has the words it had. A question nobody asks any more is its answer there, or a gap that is named and that keeps the document from being complete.
        for (const where of typed) for (const key of where === "open" ? [] : before[where]) {
          const label = page.live.state.fields[key]?.label;
          if (answered.includes(key)) expect(text).toContain("It says " + QUESTIONS[key][1] + " here.");
          else if (!isAsked(key)) expect(text).toMatch(/It says \[[^[\]]+: fill in\] here\./);
          else expect(label).toBeTruthy();
        }
        const gaps = [...new Set([...text.matchAll(/\[[^[\]]+: fill in\]/g)].map(([gap]) => gap))];
        for (const gap of gaps) {
          if (!isReload || changes.length === 1) expect(told).toContain(gap);
          expect(openPoints(page.live).needs.join("\n")).toContain(gap);
        }
        const { result, documentId } = await page.generate();
        expect(result).toMatchObject({ status: "GENERATED" });
        const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
        for (const where of typed) expect(content).toContain("ZZTYPED in " + where + ".");
      }),
      { numRuns: 60 },
    );
  }, 300_000);

  it("a question that is new is asked where its words print, and one that is gone and was answered is told", async () => {
    const page = await start({ added: ["custom.bankName"], linked: [], each: [] }, ["custom.bankName"], ["open"]);
    await publish("added", ["custom.branch"]);
    await page.reload();
    expect(textOf(page.live.doc, page.live)).toContain("It says ZZ Bank here.");
    expect(page.company.problems).toEqual([expect.objectContaining({ gone: true, templateId, message: expect.stringContaining("“ZZ Bank”") })]);
    await page.read();
    expect(page.company.problems).toHaveLength(1);
    // Nobody wrote in this one: it is as the library has it.
    const fresh = makeSetupPage(t.ctx, t.company.id, templateId, { own: page.state.own });
    await fresh.read();
    expect(fresh.live.state.fieldOrder).toContain("custom.branch");
    expect(fresh.company.problems).toEqual([]);
  });
});
