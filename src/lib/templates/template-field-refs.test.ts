import { describe, expect, it } from "vitest";
import { templateFieldRefs } from "./template-field-refs";
import { templatePartialKeys } from "./template-partial-keys";
import type { TiptapNode } from "./tiptap-types";

const doc: TiptapNode = {
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "{{company.name}} and {{today}}" }] },
    { type: "paragraph", content: [{ type: "text", text: "{{#each officers as officer}}" }] },
    { type: "paragraph", content: [{ type: "text", text: "{{officer.name}}" }] },
    { type: "paragraph", content: [{ type: "text", text: "{{/each}}" }] },
    { type: "paragraph", content: [{ type: "text", text: "{{> scope}}" }] },
  ],
};

describe("templateFieldRefs and templatePartialKeys", () => {
  it("keeps person-facing fields and leaves out repeat items and partials", () => {
    expect(templateFieldRefs(doc).map((ref) => ref.key)).toEqual(["company.name", "today"]);
    expect(templatePartialKeys(doc)).toEqual(["scope"]);
  });
});
