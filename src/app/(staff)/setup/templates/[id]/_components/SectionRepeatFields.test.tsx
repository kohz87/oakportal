import { Editor, type JSONContent } from "@tiptap/core";
import type { Editor as ReactEditor } from "@tiptap/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { insertSignature } from "@/components/editor/insert-signature";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SectionList } from "./SectionList";

vi.mock("../actions/get-clause-wording-action", () => ({ getClauseWordingAction: vi.fn() }));

describe("repeats and signature blocks in the section settings", () => {
  const draw = (attrs: Partial<SectionAttrs>, signature = false) => {
    const content: JSONContent[] = [{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Signers", "on"), ...attrs }, content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ" }] }] }];
    const editor = new Editor({ element: null, extensions: buildEditorExtensions({ sections: true }), content: { type: "doc", content } });
    if (signature) editor.view.dispatch(insertSignature(editor.state, "Director"));
    return renderToStaticMarkup(<SectionList editor={editor as ReactEditor} specs={[]} partials={[]} />);
  };
  const chosen = (html: string) => [...html.matchAll(/<option[^>]*selected=""[^>]*>([^<]*)</g)].map((match) => match[1]);

  it("a section that prints once has no question about who it is for", () => {
    const html = draw({});
    expect(chosen(html)).toEqual(["No rule", "Once"]);
    expect(html).not.toContain("Who it is for");
  });

  it("a rule per person shows as who it is for, in place of the rule that turns the section on, also when it is required", () => {
    const rule = { field: "director.isCorporate", op: "equals", value: "" } as const;
    for (const use of ["required", "on"] as const) {
      const html = draw({ use, repeat: "directors", rule });
      expect(chosen(html)).toEqual(["For each director", "People only"]);
      expect(html).not.toContain("Turn it on by a field");
      expect(html).toContain("for each director, people only");
    }
    expect(chosen(draw({ repeat: "contacts", rule: { field: "contact.role", op: "equals", value: "Agent" } }))).toEqual(["For each contact picked", "only when Role is Agent"]);
  });

  it("says that choosing who it is for replaces a rule that turns the section on", () => {
    expect(draw({ repeat: "directors", rule: { field: "nominee", op: "truthy" } })).toContain("Choosing here replaces the one that turns it on");
  });

  it("shows the settings of the signature block that is selected, and only then", () => {
    const html = draw({}, true);
    expect(html).toContain("Settings of the signature block");
    expect(html).toContain('value="Director"');
    expect(html).toContain("Room to sign");
    expect(draw({})).not.toContain("Settings of the signature block");
  });
});
