import { describe, expect, it } from "vitest";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { wordSample } from "../../../../../tests/helpers/word-sample";
import { convertOakDoc } from "./convert-oak-doc";

const W = wordSample();
const all = (node: TiptapNode): TiptapNode[] => [...(node.type === "oakSignature" ? [node] : []), ...(node.content ?? []).flatMap(all)];
const convert = async (body: string) => {
  const { doc } = await convertOakDoc(await W.file(body + W.text("ZZ Partner")), () => "s1");
  return { problem: findTemplateDocProblem(doc), place: (all(doc)[0]!.attrs as SignatureAttrs).place };
};
const sign = (content: string) => W.control("oakdoc.signature.v1.provider", content);
const LINE = "_".repeat(24);

describe("a line to sign on in a Word file", () => {
  it.each([
    ["one run", W.text(LINE)],
    ["several runs that look the same", W.p(W.run(LINE.slice(9)) + W.run(LINE.slice(15)))],
    ["nothing but spaces", W.text("   ")],
    ["the longest a template can have", W.text("_".repeat(200))],
  ])("has its own place: %s", async (_what, body) => {
    const { problem, place } = await convert(W.text("ZZ") + sign(body));
    expect([problem, place?.line.content]).toEqual([null, [expect.objectContaining({ type: "text" })]]);
  });

  // Review of round 6, fault 3: saving refused these, so the whole template could not be converted.
  it.each([
    ["a space before it", W.text(" " + LINE)],
    ["a space after it", W.text(LINE + " ")],
    ["letters of two kinds", W.p(W.run(LINE.slice(9)) + W.run(LINE.slice(15), "<w:b/>"))],
    ["more than a template can have", W.text("_".repeat(201))],
  ])("is the usual signature block when a template cannot hold it: %s", async (_what, body) => {
    expect(await convert(W.text("ZZ") + sign(body))).toEqual({ problem: null, place: undefined });
  });

  it("has the blank lines above it on its own page as room, not those before a page break", async () => {
    const blank = W.text("");
    const above = async (body: string) => (await convert(body)).place?.above;
    const BREAK = '<w:r><w:br w:type="page"/></w:r>';
    const three = await above(W.text("ZZ") + blank.repeat(3) + sign(W.text(LINE)));
    const one = await above(W.text("ZZ") + blank + sign(W.text(LINE)));
    expect(three).toBeGreaterThan(one!);
    expect(await above(W.text("ZZ") + blank.repeat(2) + W.text("", "<w:pageBreakBefore/>") + sign(W.text(LINE)))).toBe(one);
    expect(await above(W.text("ZZ") + blank.repeat(3) + sign(W.text(LINE, "<w:pageBreakBefore/>")))).toBe(0);
    expect(await above(W.p(W.run("ZZ") + BREAK) + blank + sign(W.text(LINE)))).toBe(one);
  });
});
