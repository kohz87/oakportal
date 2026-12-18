import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { KeyboardShortcuts } from "./KeyboardShortcuts";

describe("KeyboardShortcuts", () => {
  const html = renderToStaticMarkup(<KeyboardShortcuts />);

  it("is a disclosure that starts closed", () => {
    expect(html).toContain('<details class="esg-keys"');
    expect(html).not.toContain(" open");
    expect(html).toContain("Keyboard shortcuts");
  });

  it("lists the arrow, Delete and Ctrl+D shortcuts", () => {
    expect(html).toContain("Arrow keys move the selected field");
    expect(html).toContain("Delete removes it, Ctrl+D duplicates it");
  });

  it("lists keys only, not mouse steps", () => {
    expect(html).toContain("Enter places the chosen field");
    expect(html).not.toMatch(/click|Drag/);
  });
});
