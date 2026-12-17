import { describe, expect, it } from "vitest";
import { getSchema } from "@tiptap/core";
import { buildEditorExtensions } from "./editor-extensions";
import { prepareDocumentBody } from "@/server/generation/prepare-document-body";

const names = (extensions: ReturnType<typeof buildEditorExtensions>) => extensions.map((extension) => extension.name);

describe("buildEditorExtensions", () => {
  it("leaves out the image, colour and font size extensions for templates", () => {
    const list = names(buildEditorExtensions());
    expect(list).not.toContain("image");
    expect(list).not.toContain("textStyle");
    expect(list).not.toContain("color");
    expect(list).not.toContain("fontSize");
  });

  // The editor drops whatever its schema has no place for, so these are what keeps a picture, colour and size through a save.
  it("has a place for pictures (data: ones too), text colour and font size in a document", () => {
    const schema = getSchema(buildEditorExtensions({ documentMode: true }));
    expect(schema.nodes.image?.spec.parseDOM?.map((rule) => ("tag" in rule ? rule.tag : ""))).toContain("img[src]");
    expect(Object.keys(schema.marks.textStyle?.spec.attrs ?? {})).toEqual(expect.arrayContaining(["color", "fontSize"]));
  });

  it("offers no formatting the server's cleaner would drop on save", () => {
    const schema = getSchema(buildEditorExtensions({ documentMode: true }));
    const mark = schema.marks.textStyle!;
    expect(Object.keys(mark.spec.attrs ?? {}).sort()).toEqual(["color", "fontSize"]);
    expect(schema.marks.highlight).toBeUndefined();
    const [tag, attrs] = mark.spec.toDOM!(mark.create({ color: "#1d4ed8", fontSize: "14pt" }), true) as [string, { style: string }];
    const saved = prepareDocumentBody("<p><" + tag + ' style="' + attrs.style + '">ZZ UX TEST</' + tag + "></p>");
    expect(saved).toContain("color:#1d4ed8");
    expect(saved).toContain("font-size:14pt");
  });
});
