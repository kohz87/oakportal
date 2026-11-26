import { describe, expect, it } from "vitest";
import { extractPlaceholders } from "./extract-placeholders";
import { templatePlaceholders } from "./template-placeholders";
import type { TiptapNode } from "./tiptap-types";

describe("extractPlaceholders", () => {
  it("finds field and partial tokens without repeats", () => {
    const refs = extractPlaceholders("{{company.name}} {{company.name}} {{> sow}} {{#each officers as officer}}");
    expect(refs).toEqual([
      { type: "partial", key: "sow" },
      { type: "field", key: "company.name" },
    ]);
  });
});

describe("templatePlaceholders", () => {
  it("collects tokens from nested blocks and list items", () => {
    const doc: TiptapNode = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "{{firm.name}}" }] },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "UEN {{company.uen}}" }] }],
            },
          ],
        },
      ],
    };
    expect(templatePlaceholders(doc)).toEqual([
      { type: "field", key: "firm.name" },
      { type: "field", key: "company.uen" },
    ]);
  });
});
