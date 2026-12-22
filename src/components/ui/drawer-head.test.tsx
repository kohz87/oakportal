import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "./Drawer";
import { DrawerHead } from "./DrawerHead";

vi.mock("./OverlayPortal", () => ({ OverlayPortal: ({ children }: { children: ReactNode }) => children }));
vi.mock("./DiscardChangesDialog", () => ({ DiscardChangesDialog: () => null }));

describe("the drawer's header row", () => {
  it("holds the title and the one X, with no row of its own above", () => {
    const html = renderToStaticMarkup(
      <Drawer open onClose={() => {}} label="Task">
        <DrawerHead title="ZZ UX TEST title" />
      </Drawer>,
    );
    expect(html).not.toContain("drawer-x");
    expect(html.match(/aria-label="Close"/g)).toHaveLength(1);
    expect(html).toMatch(/<div class="drawer-bar"><h2 title="ZZ UX TEST title">ZZ UX TEST title<\/h2><button[^>]*class="modal-x"/);
  });

  it("stays on top while scrolling, above the tab arrows, and keeps the title to two lines beside the X", () => {
    const css = readFileSync(join(process.cwd(), "src/styles/work.css"), "utf8");
    expect(css).toMatch(/\.drawer-bar\{[^}]*position:sticky;top:-22px;z-index:3/);
    expect(css).toMatch(/\.drawer-bar h2\{[^}]*flex:1;min-width:0;[^}]*-webkit-line-clamp:2/);
    expect(css).not.toContain(".drawer-x");
  });
});
