import { describe, expect, it } from "vitest";
import { renderTemplateBody } from "./render-template-body";
import type { TiptapNode } from "./tiptap-types";

const block = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });

describe("repeat blocks with data that is not there", () => {
  it("shows a notice when the list is missing from the data", () => {
    const out = renderTemplateBody(doc(block("{{#each officers as officer}}"), block("{{officer.name}}"), block("{{/each}}")), {}, new Map(), "preview");
    expect(out).toBe("<p>[missing list: officers]</p>");
  });

  it("renders nothing for an empty list", () => {
    const out = renderTemplateBody(doc(block("{{#each officers as officer}}"), block("{{officer.name}}"), block("{{/each}}")), { officers: [] }, new Map(), "preview");
    expect(out).toBe("");
  });
});
