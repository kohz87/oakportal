import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EditorSaveBar } from "./EditorSaveBar";

const render = (props: Partial<Parameters<typeof EditorSaveBar>[0]>) =>
  renderToStaticMarkup(<EditorSaveBar dirty={false} pending={false} backHref="/documents/generated/d1" {...props} />);

describe("EditorSaveBar", () => {
  it("says all changes are saved when nothing is unsaved", () => {
    expect(render({})).toContain("All changes saved.");
  });

  it("warns about unsaved changes and says saving prints the PDF again", () => {
    expect(render({ dirty: true })).toContain("Unsaved changes. Saving prints the PDF again.");
  });

  it("says saving is under way and disables Save while pending", () => {
    const html = render({ dirty: true, pending: true });
    expect(html).toContain("Saving...");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Save<\/button>/);
  });

  it("links back to the document", () => {
    expect(render({})).toContain('href="/documents/generated/d1"');
  });
});
