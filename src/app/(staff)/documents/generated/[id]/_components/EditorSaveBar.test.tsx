import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SaveBarNext } from "../_lib/save-bar-next";
import { EditorSaveBar } from "./EditorSaveBar";

const render = (props: Partial<Parameters<typeof EditorSaveBar>[0]>) =>
  renderToStaticMarkup(<EditorSaveBar dirty={false} pending={false} {...props} />);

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

  // Regression: the message of a refused save stood below the document, out of view, so pressing Save seemed to do nothing.
  it("shows why a save was refused inside the bar", () => {
    expect(render({ dirty: true, error: <p role="alert">Someone else saved first.</p> })).toMatch(/^<div class="tpl-save-row stuck"><p role="alert">Someone else saved first\.<\/p>/);
  });

  it("has what follows on Save on a page that goes on from here, and nothing elsewhere", () => {
    const bar = <EditorSaveBar dirty={false} pending={false} />;
    expect(renderToStaticMarkup(<SaveBarNext value={{ buttons: <i>FINALISE</i>, tell: () => {} }}>{bar}</SaveBarNext>)).toMatch(/Save<\/button><i>FINALISE<\/i>/);
    expect(renderToStaticMarkup(bar)).toMatch(/Save<\/button><\/div>$/);
  });

  it("has no way back of its own: the page heading has the Back button", () => {
    expect(render({})).not.toContain("<a ");
  });
});
