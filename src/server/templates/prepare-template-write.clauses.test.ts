import { describe, expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { prepareTemplateWrite } from "./prepare-template-write";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: TiptapNode[]): TiptapNode => ({ type: "doc", content });

describe("the questions a template with a standard clause asks", () => {
  it("a name a clause gives the people of its own repeat stays a question where the template asks it outside", () => {
    const clauses = new Map([["signers", doc(line("{{#each officers as signer}}"), line("{{signer.name}} of {{place}}"), line("{{/each}}"))]]);
    const keys = (content: TiptapNode) => prepareTemplateWrite(content, clauses).placeholders.map((one) => (one as { key: string }).key);
    expect(keys(doc(line("{{> signers}}"), line("Signed by {{signer.name}}"))).sort()).toEqual(["place", "signer.name"]);
    expect(keys(doc(line("{{> signers}}")))).toEqual(["place"]);
  });
});
