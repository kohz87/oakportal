import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Editor } from "@tiptap/react";
import { EditorHistoryButtons } from "./EditorHistoryButtons";
import { ShortToolbar } from "./ShortToolbar";
import { TableEditButtons } from "./TableEditButtons";

// Stand-ins for the editor: only the calls the buttons make while they draw.
const noHistory = { can: () => ({ undo: () => false, redo: () => false }), isActive: () => false } as unknown as Editor;
const canUndo = { can: () => ({ undo: () => true, redo: () => false }), isActive: () => false } as unknown as Editor;
const inTable = { can: () => ({ undo: () => false, redo: () => false }), isActive: (name: string) => name === "table" } as unknown as Editor;

describe("EditorHistoryButtons", () => {
  it("greys out undo when there is nothing to undo", () => {
    const html = renderToStaticMarkup(<EditorHistoryButtons editor={noHistory} />);
    expect(html.match(/<button[^>]*aria-label="Undo"[^>]*>/)?.[0]).toContain("disabled");
  });

  it("lets undo be used when there is something to undo", () => {
    const html = renderToStaticMarkup(<EditorHistoryButtons editor={canUndo} />);
    expect(html.match(/<button[^>]*aria-label="Undo"[^>]*>/)?.[0]).not.toContain("disabled");
    expect(html).toContain('aria-label="Redo"');
  });
});

describe("IndentButtons", () => {
  it("stand in the first row of the toolbar, with their keys in the tooltip", () => {
    const html = renderToStaticMarkup(<ShortToolbar editor={noHistory} fields={false}>ZZ rest</ShortToolbar>);
    expect(html).toMatch(/aria-label="Indent less" title="Indent less \(Ctrl\+\[\)".*aria-label="Indent more" title="Indent more \(Ctrl\+\]\)".*>More</);
    expect(html).not.toContain("ZZ rest");
  });
});

describe("TableEditButtons", () => {
  it("shows nothing outside a table", () => {
    expect(renderToStaticMarkup(<TableEditButtons editor={noHistory} />)).toBe("");
  });

  it("shows the row and column commands inside a table", () => {
    const html = renderToStaticMarkup(<TableEditButtons editor={inTable} />);
    expect(html).toContain('aria-label="Row below"');
    expect(html).toContain('aria-label="Column right"');
    expect(html).toContain("Delete row");
    expect(html).toContain("Delete column");
    expect(html).toContain("Delete table");
  });
});
