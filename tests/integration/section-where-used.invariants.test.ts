import "./load-test-env";
import fc from "fast-check";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { partialUsageCounts } from "@/server/templates/partial-usage";
import { templatesUsingPartial } from "@/server/templates/templates-using-partial";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const NAMES = ["zz_a", "zz_b", "zz_c", "zz_d"] as const;
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const link = (name: string) => para("{{> " + name + "}}");
const name = fc.constantFrom(...NAMES);

// A template says it uses a section in its text, in a section, or as one of its standard resolutions; one kept only as HTML in that HTML, a Word file as a section it pinned. A section may name others, also in a circle.
const world = fc.record({
  inside: fc.tuple(...NAMES.map(() => fc.uniqueArray(name, { maxLength: 2 }))),
  templates: fc.array(fc.record({ text: fc.array(name, { maxLength: 2 }), parts: fc.array(name, { maxLength: 2 }), standard: fc.array(name, { maxLength: 2 }), old: fc.constantFrom("none", "html", "word"), binned: fc.boolean() }), { minLength: 1, maxLength: 4 }),
});

describe("where a section is used (integration)", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("names exactly the live templates a change to it reaches, for any set of templates", async () => {
    const { ctx, workspaceId, userId } = await makeVaultUser("where-used", [["templates", "READ"], ["partials", "READ"]]);
    created.push(workspaceId);
    const ids = new Map<string, string>();
    for (const one of NAMES) ids.set(one, (await db.templatePartial.create({ data: { workspaceId, name: one, content: "", createdById: userId } })).id);
    await fc.assert(
      fc.asyncProperty(world, async ({ inside, templates }) => {
        await db.documentTemplate.deleteMany({ where: { workspaceId } });
        for (const [at, one] of NAMES.entries()) await db.templatePartial.update({ where: { id: ids.get(one)! }, data: { contentJson: { type: "doc", content: [para("ZZ"), ...inside[at]!.map(link)] } } });
        const rows = templates.map(({ text, parts, standard, old, binned }, at) => ({
          workspaceId,
          createdById: userId,
          name: "ZZ UX TEST " + at,
          category: "RESOLUTION" as const,
          content: old === "html" ? "<p>ZZ</p>" + [...text, ...parts].map((part) => "<p>{{&gt; " + part + "}}</p>").join("") : "",
          deletedAt: binned ? new Date() : null,
          contentJson: old === "word" ? { oakDoc: { sha256: "a".repeat(64), storageKey: "zz", fileName: "zz.docx" }, oakDocPartials: [...text, ...parts].map((part) => ({ partialId: ids.get(part)!, version: 1, sha256: "b".repeat(64), storageKey: "zz", nested: [] })) } : old === "html" ? { type: "doc", content: [{ type: "paragraph" }] } : { type: "doc", content: [...text.map(link), ...parts.map((part, i) => ({ type: "oakSection", attrs: { ...newSectionAttrs("s" + i, "ZZ", "off") }, content: [link(part)] }))] },
          ...(standard.length > 0 ? { resolutionPreset: { subject: "", sections: standard.map((part, i) => ({ id: "r" + i, kind: "PARTIAL", heading: "ZZ", partialId: ids.get(part)! })) } } : {}),
        }));
        await db.documentTemplate.createMany({ data: rows });
        const reaches = (from: string, seen = new Set<string>()): Set<string> => {
          if (!seen.has(from)) { seen.add(from); inside[NAMES.indexOf(from as (typeof NAMES)[number])]!.forEach((next) => reaches(next, seen)); }
          return seen;
        };
        const counts = await partialUsageCounts(ctx);
        for (const one of NAMES) {
          const wanted = templates.flatMap(({ text, parts, standard, binned }, at) => (!binned && [...text, ...parts, ...standard].some((from) => reaches(from).has(one)) ? ["ZZ UX TEST " + at] : []));
          expect((await templatesUsingPartial(ctx, one)).map((row) => row.name).sort()).toEqual(wanted);
          expect(counts.get(one) ?? 0).toBe(wanted.length);
        }
      }),
      { numRuns: 40 },
    );
  }, 120_000);
});
