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

  it("has Stop only where asked for, unavailable while no tool is armed but still focusable", () => {
    const render = (armed?: boolean) =>
      renderToStaticMarkup(
        <UndoRedoButtons canUndo canRedo onUndo={() => undefined} onRedo={() => undefined} stop={armed === undefined ? undefined : { armed, onStop: () => undefined }} />,
      );
    expect(render()).not.toContain("Stop");
    // Never the disabled attribute: that would drop keyboard focus when Stop is pressed.
    expect(countDisabled(render(false))).toBe(0);
    expect(render(false)).toMatch(/<button[^>]*aria-disabled="true"[^>]*>Stop<\/button>/);
    expect(render(true)).toMatch(/<button[^>]*aria-disabled="false"[^>]*>Stop<\/button>/);
    expect(render(true)).toContain(">Stop</button>");
  });
});
