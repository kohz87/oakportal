// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { personCopyId } from "@/lib/live-doc/people/person-copy-id";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResolutionFixture } from "./helpers/make-resolution-fixture";
import { makeSetupPage } from "./helpers/make-setup-page";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let t: Awaited<ReturnType<typeof makeResolutionFixture>>;
let templateId: string;
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const LIST = "repeat.directors";

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeResolutionFixture("taken-out-people");
  for (const name of ["ZZ Tan Ah Kow", "ZZ Lim Bee Hoon"]) await db.companyOfficer.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, role: "DIRECTOR", name, isCurrent: true } });
  templateId = (await createTemplate(t.ctx, { name: "ZZ UX TEST Consent", category: "OTHER", pageSize: "A4", contentJson: { type: "doc", content: [section("open", { use: "required" }, line("Of {{company.name}}.")), section("each", { repeat: "directors" }, line("I, {{director.name}}, agree."))] } })).value.id;
}, 60_000);
afterAll(() => deleteTestWorkspace(db, t.workspaceId));

const say = (live: LiveDocument, id: string, said: string): LiveDocument => ({ ...live, doc: { ...live.doc, content: live.doc.content!.map((node) => (node.attrs?.id === id ? { ...node, content: [...node.content!, line(said)] } : node)) } });

describe("words about somebody who was taken out (integration)", () => {
  it("are not printed, and are back with them: on the page, in another window, and in the draft that was made", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    const [gone] = page.live.state.people[LIST]!;
    page.edit(say(page.live, personCopyId("each", gone!.key), "ZZTYPED about them."));
    page.edit(removePerson(page.live, LIST, gone!.key));
    await page.reload();
    expect(renderLiveHtml(addPerson(page.live, LIST, gone!))).toContain("ZZTYPED about them.");
    const { result, documentId } = await page.generate();
    expect(result).toMatchObject({ status: "GENERATED" });
    const made = readStoredLive(await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }))!;
    expect(renderLiveHtml(made)).not.toContain("ZZTYPED");
    expect(made.state.people[LIST]!.map(({ key }) => key)).not.toContain(gone!.key);
    expect(renderLiveHtml(addPerson(made, LIST, gone!))).toContain("ZZTYPED about them.");
  });

  it("whom the company does not have any more stop nothing: the draft is made without them", async () => {
    const page = makeSetupPage(t.ctx, t.company.id, templateId);
    await page.read();
    const gone = page.live.state.people[LIST]![1]!;
    page.edit(say(page.live, personCopyId("each", gone.key), "ZZTYPED about them."));
    page.edit(removePerson(page.live, LIST, gone.key));
    await db.companyOfficer.delete({ where: { id: gone.key.split(":")[1]! } });
    const { result } = await page.generate();
    expect(result).toMatchObject({ status: "GENERATED" });
  });
});
