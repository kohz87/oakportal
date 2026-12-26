// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";

const W = wordSample();
const FILES = ["good", "lost", "condition", "repeat", "signature", "picture", "nested", "company field", "empty", "damaged"] as const;
// As createPartial saves them and a new agreement copies them: ">" is "&gt;" there, and an empty line is a break.
const WRITTEN = {
  good: ["ZZ Agreed wording"],
  blank: [""],
  "condition tag": ["{{#if service.endDate}}", "ZZ Agreed wording", "{{/if}}"],
  "condition in a line": ["ZZ Agreed wording {{#if service.endDate}}until then{{else}}always{{/if}}"],
  "repeat tag": ["ZZ Agreed wording", "{{#each officers as officer}}", "{{officer.name}}", "{{/each}}"],
  "nested tag": ["ZZ Agreed wording", "{{> zz-other}}"],
  "nested tag in a line": ["ZZ Agreed wording {{> zz-other}} & more"],
} as const;
const COPIES = [...(Object.keys(WRITTEN) as (keyof typeof WRITTEN)[]), "record stub", "record stub cleaned", "pinned stub", "pinned stub without its pin", "pinned stub cleaned", "stub inside good text"] as const;
const NOW = ["same Word file", "newer text", "newer Word file", "newer blank text", "newer text with a stub in it", "in the bin"] as const;
type File = Awaited<ReturnType<typeof t.word>>;
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
const files = {} as Record<(typeof FILES)[number], File>;
let newer: File;
const saved = {} as Record<keyof typeof WRITTEN, string>;

beforeAll(async () => {
  t = await makeScopeFixture("scope-states");
  const say = W.text("ZZ Agreed wording");
  const when = { ZZ: { field: "company.uen", operator: "truthy" as const } };
  files.good = await t.word(await W.file(say + W.p(W.field("service.variantName"))));
  files.lost = await t.word(await W.file(say + W.text("ZZ Lost")), false);
  files.condition = await t.word(await W.file(say + W.when("ZZ", W.text("ZZ Only then")), when));
  files.repeat = await t.word(await W.file(say + W.repeat("repeat.directors", W.p(W.field("director.name")))));
  files.signature = await t.word(await W.file(say + W.control("oakdoc.signature.client", W.text("ZZ Sign"))));
  files.picture = await t.word(await W.file(say + W.p("<w:r><w:drawing/></w:r>")));
  files.nested = await t.word(await W.file(say + W.control("oakdoc.partial:zz", W.text("[Partial: ZZ]"))));
  files["company field"] = await t.word(await W.file(say + W.p(W.field("company.name"))));
  files.empty = await t.word(await W.file(W.p("")));
  files.damaged = await t.word(new TextEncoder().encode("ZZ not a Word file"));
  for (const name of Object.keys(WRITTEN) as (keyof typeof WRITTEN)[]) saved[name] = (await t.written(...WRITTEN[name])).copy;
  newer = await t.word(await W.file(W.text("ZZ Newer wording in Word")));
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

const text = (words: string) => ({ content: "<p>" + words + "</p>", contentJson: { type: "doc", content: [{ type: "paragraph", content: words === "" ? [] : [{ type: "text", text: words }] }] } });
const cleaned = (html: string) => html.replace(/ data-oakdoc-[a-z]+="[^"]*"/g, "");

describe("a scope of work in every state it can be in (integration)", () => {
  it("prints the words agreed or stops and names the service: never a Word stub, never another version's words", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...COPIES), fc.constantFrom(...FILES), fc.constantFrom(...NOW), fc.boolean(), async (copy, file, now, hasHistory) => {
        const agreed: { content: string; contentJson: Prisma.InputJsonValue } = { content: t.RECORD_STUB, contentJson: files[file] };
        const same = now === "same Word file" || now === "in the bin";
        const current = same ? agreed : now === "newer text" ? text("ZZ Newer wording") : now === "newer blank text" ? text("") : now === "newer Word file" ? { content: t.RECORD_STUB, contentJson: newer } : { ...text("ZZ Newer wording"), content: "<p>ZZ Newer wording</p>" + t.RECORD_STUB };
        const scope = await t.scope({ ...current, version: same ? 1 : 2 });
        if (now === "in the bin") await db.templatePartial.update({ where: { id: scope.id }, data: { deletedAt: new Date() } });
        if (!same && hasHistory) await db.templatePartialVersion.create({ data: { workspaceId: t.workspaceId, partialId: scope.id, version: 1, name: scope.name, category: "AGREEMENT", ...agreed, reason: "before_history" } });
        const pin = { partialId: scope.id, version: 1, sha256: files[file].oakDoc.sha256, storageKey: files[file].oakDoc.storageKey, nested: [] };
        const pinned = {
          ...saved,
          "record stub": t.RECORD_STUB,
          "record stub cleaned": cleaned(t.RECORD_STUB),
          "pinned stub": t.pinnedStub(pin),
          "pinned stub without its pin": t.pinnedStub({ partialId: scope.id }),
          "pinned stub cleaned": cleaned(t.pinnedStub(pin)),
          "stub inside good text": saved.good + t.RECORD_STUB + "<p>ZZ More</p>",
        }[copy];
        const { documents, problems } = await t.open((await t.agreement(scope.id, [pinned])).id);
        const messages = problems.map((one) => one.message).join(" ");
        if (documents.length === 0) {
          expect(messages).toContain("ZZ Service 1");
          expect(messages).not.toMatch(/partial/i);
          expect(messages.length).toBeGreaterThan(60);
        } else {
          const html = renderLiveHtml(documents[0]!.live);
          expect(html).toContain("ZZ Agreed wording");
          expect(html).not.toMatch(/word-native|word partial|oakdoc|\{\{|ZZ Newer/i);
          expect(messages).toBe("");
        }
        const isStub = copy.includes("stub") && copy !== "stub inside good text";
        const known = same || hasHistory || copy === "pinned stub";
        expect(documents.length === 1).toBe(copy === "good" || (isStub && file === "good" && known));
      }),
      { numRuns: 200 },
    );
  }, 240_000);
});
