import { describe, expect, it } from "vitest";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { stillRefused } from "./still-refused";

const VALUES = { name: "ZZ", description: "", category: "LETTER", pageSize: "A4" };
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });
const stray = (name: string) => doc(line("ZZ see {{> " + name + "}}"));
const left = (state: object, sent: { doc: TiptapNode; name?: string }, now: { doc: TiptapNode; name?: string }) => {
  const page = (one: { doc: TiptapNode; name?: string }) => ({ values: { ...VALUES, name: one.name ?? "ZZ" }, doc: one.doc });
  return stillRefused({ ok: false, ...state }, page(sent), page(now));
};

// Regression: the red words stayed beside Publish until the next publish, also when the place was put right.
describe("what is left of a refused publish", () => {
  const words = strayLinksProblem(stray("zz_one"))!;
  const refused = { error: words, fieldErrors: { contentJson: [words] } };
  it("over the text goes once that is right, stays while another change leaves it wrong, and names the next place", () => {
    expect(left(refused, { doc: stray("zz_one") }, { doc: stray("zz_one") })?.error).toBe(words);
    expect(left(refused, { doc: stray("zz_one") }, { doc: doc(...stray("zz_one").content!, line("ZZ more")) })?.fieldErrors?.contentJson).toEqual([words]);
    expect(left(refused, { doc: stray("zz_one") }, { doc: stray("zz_two") })?.fieldErrors?.contentJson?.[0]).toContain("zz_two");
    expect(left(refused, { doc: stray("zz_one") }, { doc: doc(line("ZZ")) })).toBeNull();
  });
  it("over a detail goes with that detail alone, and what no typing mends stays", () => {
    const name = { error: "Name is required", fieldErrors: { name: ["Name is required"] } };
    expect(left(name, { doc: doc(), name: "" }, { doc: doc(line("ZZ")), name: "" })?.fieldErrors).toEqual({ name: ["Name is required"] });
    expect(left(name, { doc: doc(), name: "" }, { doc: doc(), name: "ZZ" })).toBeNull();
    expect(left({ error: "Somebody else published." }, { doc: doc() }, { doc: doc(line("ZZ")) })?.error).toBe("Somebody else published.");
  });
  // Regression: one letter in another line, or a new name, took the reason away.
  it("for a reason only the server knows stays until the next publish, whatever is typed", () => {
    for (const state of [{ error: "ZZ library", fieldErrors: {} }, { error: "ZZ library", fieldErrors: { contentJson: ["ZZ library"] } }]) {
      expect(left(state, { doc: doc() }, { doc: doc(line("ZZ")) })?.error).toBe("ZZ library");
      expect(left(state, { doc: doc() }, { doc: doc(), name: "ZZ new" })?.error).toBe("ZZ library");
    }
  });
});
