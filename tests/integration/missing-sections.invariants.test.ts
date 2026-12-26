// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { restorePartial } from "@/server/recycle-bin/restore-partial";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { planClearing } from "./helpers/plan-clearing";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async ({ html }: { html: string }) => ({ bytes: Buffer.from("%PDF-1.4 ZZ UX TEST " + html), anchors: [] }) }));

let workspaceId = "";
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

// Four sections, of which one may print only a later one, and three templates. Everything after is done by its number.
const at = fc.nat(2);
const prints = fc.subarray([0, 1, 2, 3], { maxLength: 3 });
const step = fc.oneof(
  { weight: 3, arbitrary: fc.record({ kind: fc.constant("clear" as const), keep: fc.subarray([0, 1, 2], { maxLength: 2 }) }) },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("bin" as const), template: at, sections: prints }) },
  // What the database holds when a section went some other way: its own page, or a clearing that did not see a new template.
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("drop" as const), section: fc.nat(3) }) },
  { weight: 3, arbitrary: fc.record({ kind: fc.constant("restore" as const), template: at }) },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("restoreSection" as const), section: fc.nat(3) }) },
  { weight: 1, arbitrary: fc.constant({ kind: "undo" as const }) },
  { weight: 2, arbitrary: fc.constant({ kind: "purge" as const }) },
  { weight: 1, arbitrary: fc.record({ kind: fc.constant("edit" as const), template: at, prints }) },
  // Often with a section that has just gone, so that refusals are tried as well.
  { weight: 5, arbitrary: fc.record({ kind: fc.constant("start" as const), template: at, lost: fc.option(fc.nat(3)) }) },
  { weight: 3, arbitrary: fc.constant({ kind: "make" as const }) },
);
const world = fc.record({ sections: fc.tuple(...[0, 1, 2].map((i) => fc.subarray([1, 2, 3].filter((one) => one > i)))), templates: fc.tuple(prints, prints, prints), steps: fc.array(step, { minLength: 4, maxLength: 12 }) });

it("whatever is cleared, restored, removed for good, changed or started: a document is made whole, or refused where its page said so", async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const t = await makeClearFixture("missing-property");
  workspaceId = t.ws.id;
  const companyId = t.companies[0]!.id;
  let round = 0;
  const seen = { made: 0, refused: 0, spared: 0 };
  await fc.assert(
    fc.asyncProperty(world, async ({ sections, templates, steps }) => {
      const tag = "r" + round++ + "-";
      const text = (own: string, printed: readonly number[]): TiptapNode => t.doc(own, ...printed.map((i) => "{{> " + tag + i + "}}"));
      const S: { id: string }[] = [];
      for (const i of [0, 1, 2, 3]) S.push(await t.section(tag + i, "ZZ words of " + tag + i + ".", ...(text("", sections[i] ?? []).content!.slice(1).map((node) => node.content![0]!.text!))));
      const T: { id: string }[] = [];
      for (const [i, printed] of templates.entries()) T.push(await t.template("ZZ UX TEST " + tag + "letter " + i, text("Dear {{company.name}},", printed)));
      // Every section a text prints, with the ones inside.
      const reach = (printed: readonly number[]): number[] => [...new Set(printed.flatMap((i) => [i, ...reach(sections[i] ?? [])]))].sort();
      const current = templates.map((one) => [...one]);
      const waiting: { batchId: string; itemId: string; documentId: string; reach: number[] }[] = [];
      const done = new Map<string, string>();
      let group: string | null = null;
      const live = async (id: string) => (await db.documentTemplate.count({ where: { id, deletedAt: null } })) > 0;

      const drop = (i: number) => db.templatePartial.updateMany({ where: { id: S[i]!.id, deletedAt: null }, data: { deletedAt: new Date() } });
      const make = async () => {
        const one = waiting.shift();
        if (!one) return;
        // A batch that was started finishes, whatever went since.
        expect(await generateBatchItem(t.owner, one)).toMatchObject({ status: "GENERATED" });
        const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: one.documentId } });
        expect([0, 1, 2, 3].filter((i) => content.includes("ZZ words of " + tag + i + "."))).toEqual(one.reach);
        done.set(one.documentId, content);
        seen.made += 1;
      };

      for (const doing of steps) {
        if (doing.kind === "clear") {
          const go = await planClearing(t.owner, { templateIds: [...doing.keep.map((i) => T[i]!.id), t.plain.id, t.presetTemplate.id] });
          if (go.templateIds.length + go.sectionIds.length > 0) group = (await clearTemplates(t.owner, { go, word: "REMOVE" })).groupId;
        } else if (doing.kind === "bin") await moveToBin(t.owner, { templateIds: [T[doing.template]!.id], sectionIds: doing.sections.map((i) => S[i]!.id) }).catch(() => undefined);
        else if (doing.kind === "drop") await drop(doing.section);
        else if (doing.kind === "restore") {
          const back = await restoreTemplate(t.owner, { id: T[doing.template]!.id }).catch(() => null);
          // What is not named as missing is there: the template can be used at once.
          if (back?.missing.length === 0) expect((await openSetupDocuments(t.owner, { templateIds: [back.id], companyId, open: [back.id] })).problems).toEqual([]);
        } else if (doing.kind === "restoreSection") await restorePartial(t.owner, { id: S[doing.section]!.id }).catch(() => null);
        else if (doing.kind === "undo") await (group && undoBinGroup(t.owner, { groupId: group }).catch(() => null));
        else if (doing.kind === "purge") await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
        else if (doing.kind === "edit") {
          const { id } = T[doing.template]!;
          const saved = (await live(id)) && (await updateTemplate(t.owner, id, { name: "ZZ UX TEST " + tag + "letter " + doing.template, category: "OTHER", contentJson: text("Dear {{company.name}},", doing.prints) }).then(() => true, () => false));
          if (saved) current[doing.template] = doing.prints;
        } else if (doing.kind === "make") await make();
        else {
          const { id } = T[doing.template]!;
          if (!(await live(id))) continue;
          if (doing.lost !== null) await drop(doing.lost);
          const page = await openSetupDocuments(t.owner, { templateIds: [id], companyId, open: [id] });
          const there = new Set((await db.templatePartial.findMany({ where: { id: { in: S.map((one) => one.id) }, deletedAt: null }, select: { id: true } })).map((one) => one.id));
          const printed = reach(current[doing.template]!);
          const whole = printed.every((i) => there.has(S[i]!.id));
          expect(page.problems.length === 0).toBe(whole);
          const started = await startGenerationBatch(t.owner, { templateIds: [id], companyIds: [companyId], masterValues: {}, fillDefaults: true }).catch((err: Error) => err.message);
          if (typeof started === "string") {
            expect(page.problems.map((one) => one.message)).toEqual([started]);
            expect(started).toContain("cannot be made: ");
            seen.refused += 1;
            continue;
          }
          expect(whole).toBe(true);
          expect(renderLiveHtml(page.documents[0]!.live as LiveDocument)).not.toMatch(/\[missing (section|partial)/);
          waiting.push({ batchId: started.batchId, itemId: started.items[0]!.itemId, documentId: started.items[0]!.documentId, reach: printed });
        }
      }
      const spared = waiting.length;
      await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
      while (waiting.length > 0) await make();
      seen.spared += spared;
      // No paper says that a section is missing, and what was made has not changed.
      expect(await db.generatedDocument.count({ where: { workspaceId, OR: [{ content: { contains: "missing section" } }, { content: { contains: "missing partial" } }] } })).toBe(0);
      for (const [id, content] of done) {
        expect((await db.generatedDocument.findUniqueOrThrow({ where: { id } })).content).toBe(content);
        await finaliseGeneratedDocument(t.owner, { documentId: id });
      }
    }),
    { numRuns: 40 },
  );
  // The test means something only when all of it happened.
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(3);
}, 300_000);
