import { deepStrictEqual } from "node:assert";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { sectionedDocs } from "../../../../tests/helpers/live-doc-arbitraries";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { renewSectionIds } from "./renew-section-ids";
import { sectionedDocSchema } from "./sectioned-doc-schema";

describe("renewSectionIds", () => {
  // Every section id and every reference in reading order.
  const idsIn = (node: TiptapNode, type: string, key: string): string[] => [
    ...(node.type === type ? [String(node.attrs?.[key])] : []),
    ...(node.content ?? []).flatMap((child) => idsIn(child, type, key)),
  ];
  const sectionsOf = (doc: TiptapNode) => idsIn(doc, "oakSection", "id");
  const refsOf = (doc: TiptapNode) => idsIn(doc, "oakRef", "sectionId");
  // Counts through one-letter ids first, which the random documents use too, so clashes are tried often.
  const counter = () => {
    let n = 0;
    return () => (n++).toString(36);
  };
  // Points some references at the document's own sections; the random ones nearly always name a section that is not there.
  const aim = (doc: TiptapNode, picks: readonly number[]): TiptapNode => {
    const own = sectionsOf(doc);
    let at = 0;
    const walk = (node: TiptapNode): TiptapNode => {
      if (node.type === "oakRef") {
        const pick = picks[at++ % picks.length]!;
        return pick < own.length ? { ...node, attrs: { sectionId: own[pick]! } } : node;
      }
      return node.content ? { ...node, content: node.content.map(walk) } : node;
    };
    return walk(doc);
  };
  const docs = fc.tuple(sectionedDocs, fc.array(fc.nat(5), { minLength: 1, maxLength: 6 })).map(([doc, picks]) => JSON.parse(JSON.stringify(aim(doc, picks))) as TiptapNode);

  it("gives every section a new id, keeps each reference on its section, and stays a valid document", () => {
    fc.assert(fc.property(docs, (doc) => {
      const before = structuredClone(doc);
      const { doc: copy, ids } = renewSectionIds(doc, counter());
      deepStrictEqual(doc, before);
      expect(sectionedDocSchema.safeParse(copy).success).toBe(true);
      const old = sectionsOf(doc);
      const renewed = sectionsOf(copy);
      expect(renewed).toEqual(old.map((id) => ids.get(id)));
      expect(renewed.filter((id) => old.includes(id))).toEqual([]);
      // Same target by place; a reference to a section that is not there stays as it was and still finds nothing.
      const targets = refsOf(copy);
      refsOf(doc).forEach((target, i) => {
        expect(renewed.indexOf(targets[i]!)).toBe(old.indexOf(target));
        if (!old.includes(target)) expect(targets[i]).toBe(target);
      });
    }), { numRuns: 500 });
  });

  it("changes nothing but the ids: putting the old ones back gives the original", () => {
    fc.assert(fc.property(docs, (doc) => {
      const { doc: copy, ids } = renewSectionIds(doc, counter());
      const back = new Map([...ids].map(([old, id]) => [id, old]));
      const undo = (node: TiptapNode): TiptapNode => {
        const key = node.type === "oakSection" ? "id" : node.type === "oakRef" ? "sectionId" : null;
        const old = key ? back.get(String(node.attrs?.[key])) : undefined;
        return { ...node, ...(key && old ? { attrs: { ...node.attrs, [key]: old } } : {}), ...(node.content ? { content: node.content.map(undo) } : {}) };
      };
      deepStrictEqual(undo(copy), doc);
    }), { numRuns: 300 });
  });

  it("leaves a template without sections as it is", () => {
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{> scope}}" }] }] };
    const result = renewSectionIds(doc, counter());
    expect(result.doc).toEqual(doc);
    expect(result.ids.size).toBe(0);
  });
});
