import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UndoRedoButtons } from "./UndoRedoButtons";

describe("UndoRedoButtons", () => {
  const countDisabled = (html: string) => (html.match(/disabled=""/g) ?? []).length;

  it("disables both buttons when there is nothing to undo or redo", () => {
    const html = renderToStaticMarkup(<UndoRedoButtons canUndo={false} canRedo={false} onUndo={() => undefined} onRedo={() => undefined} />);
    expect(countDisabled(html)).toBe(2);
  });

  it("enables Undo when an edit can be undone", () => {
    const html = renderToStaticMarkup(<UndoRedoButtons canUndo canRedo={false} onUndo={() => undefined} onRedo={() => undefined} />);
    expect(countDisabled(html)).toBe(1);
    expect(html).toMatch(/<button[^>]*title="Undo \(Ctrl\+Z\)"[^>]*>Undo<\/button>/);
  });
});
