// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { openPoints } from "@/lib/live-doc/open-points";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import { orderWithAdded } from "@/lib/live-doc/sections/order-with-added";
import { removeLiveSections } from "@/lib/live-doc/sections/remove-live-sections";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { createTemplate } from "@/server/templates/create-template";
import { addedOrder } from "../../src/app/(staff)/documents/generate/_lib/added-order";
import { documentToDo } from "../../src/app/(staff)/documents/generate/_lib/document-to-do";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
// A template with a headline and a place for resolutions under it.
const make = async (use: SectionAttrs["use"]) => (await createTemplate(t.ctx, { name: "ZZ UX TEST Place " + use, category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("head", { use }, line("RESOLVED THAT:")), section("slot", { repeat: "resolutions", numbered: true, use: "required" }, line("{{resolution.heading}}"), line("{{resolution.wording}}")), section("end", { use: "required" }, line("Signed."))] } })).value.id;
const own = (id: string, category: "RESOLUTION" | "OTHER"): AddedSection => ({ id, own: { name: "ZZ " + id, category, wording: "Words of " + id + ".", use: "on" } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("resolutions-place");
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

describe("the place a template keeps for resolutions (integration)", () => {
  it("is remembered: a resolution added at the end stands under its headline, and with none left the headline is no complete document", async () => {
    for (const use of ["on", "required"] as const) {
      const page = makeSetupPage(t.ctx, t.company.id, await make(use));
      await page.read();
      // What the button at the foot of the list does (SectionsCard.tsx, SetupDesk.tsx).
      const add = async (one: AddedSection, numbered: boolean, live: LiveDocument = page.live) => page.add([one], addedOrder({ made: page.one.made, live }, orderWithAdded(live, [one.id], baseSectionIds(live.state).length, numbered), numbered));
      const first = "Add a resolution" + (use === "on" ? ", or switch off “ZZ head”." : ".");
      await add(own("here-note", "OTHER"), false);
      expect(baseSectionIds(page.live.state)).toEqual(["open", "head", "slot", "end", "here-note"]);
      await add(own("here-one", "RESOLUTION"), true);
      expect(baseSectionIds(page.live.state)).toEqual(["open", "head", "here-one", "end", "here-note"]);
      expect(openPoints(page.live).needs).toEqual([]);
      await add(own("here-two", "RESOLUTION"), true);
      expect(baseSectionIds(page.live.state)).toEqual(["open", "head", "here-one", "here-two", "end", "here-note"]);
      page.edit(removeLiveSections(page.live, ["here-one", "here-two"]));
      expect(openPoints(page.live).needs).toEqual([first]);
      await page.reload();
      expect(openPoints(page.live).needs).toEqual([first]);
      expect(documentToDo(page.state, page.company, page.at)).toBe(1);
      const { documentId } = await page.generate();
      const made = readStoredLive(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }))!;
      expect(openPoints(made).needs).toEqual([first]);
      await add(own("here-three", "RESOLUTION"), true);
      expect(baseSectionIds(page.live.state)).toEqual(["open", "head", "here-three", "end", "here-note"]);
      expect(openPoints(page.live).needs).toEqual([]);
    }
  });

  it("changes nothing of a wording kept from before documents knew their place", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, await make("on"));
    await page.read();
    page.edit({ ...page.live, doc: { ...page.live.doc, content: page.live.doc.content!.map((node, at) => (at === 0 ? { ...node, content: [...node.content!, line("ZZTYPED")] } : node)) } });
    page.keep();
    const kept = page.state.wording[page.at.companyId]![page.at.templateId]!;
    const { resolutionsUnder, ...older } = kept.state;
    expect(resolutionsUnder).toBe("head");
    page.state = { ...page.state, wording: { [page.at.companyId]: { [page.at.templateId]: { doc: kept.doc, state: older } } } };
    const next = makeSetupPage(t.ctx, page.at.companyId, page.at.templateId, page.state);
    await next.reload();
    expect(next.one.lost).toBe(false);
    expect(JSON.stringify(next.live)).toContain("ZZTYPED");
    expect(next.live.state.resolutionsUnder).toBe("head");
  });
});
