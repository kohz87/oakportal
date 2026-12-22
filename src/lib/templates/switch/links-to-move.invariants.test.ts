import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { linksToMove, type TemplateLink } from "./links-to-move";

const move = (links: readonly TemplateLink[], ids: readonly string[], to: string) => links.map((link) => (ids.includes(link.id) ? { ...link, templateId: to } : link));
const links = fc
  .array(fc.record({ holderId: fc.constantFrom("p1", "p2", "p3"), templateId: fc.constantFrom("word", "made", "other") }), { maxLength: 12 })
  .map((rows) => rows.map((row, index) => ({ ...row, id: "l" + index })));

describe("moving the links of a template", () => {
  it("switching and switching back leaves every link where it was", () => {
    fc.assert(
      fc.property(links, (before) => {
        const kept = before.filter((link) => link.templateId === "made").map((link) => link.id);
        const switched = move(before, linksToMove(before, "word", "made"), "made");
        expect(move(switched, linksToMove(switched, "made", "word", kept), "word")).toEqual(before);
      }),
    );
  });

  it("never gives a holder a template it already had, and never touches another template's links", () => {
    fc.assert(
      fc.property(links, (before) => {
        const moved = linksToMove(before, "word", "made");
        for (const link of before) {
          const had = before.some((one) => one.holderId === link.holderId && one.templateId === "made");
          expect(moved.includes(link.id)).toBe(link.templateId === "word" && !had);
        }
      }),
    );
  });

  it("takes along a link made after the switch", () => {
    expect(linksToMove([{ id: "new", holderId: "p1", templateId: "made" }, { id: "old", holderId: "p2", templateId: "made" }], "made", "word", ["old"])).toEqual(["new"]);
  });
});
