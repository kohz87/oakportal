import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SearchTrigger } from "./SearchTrigger";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("SearchTrigger", () => {
  it("has an accessible name that starts with and contains the visible text", () => {
    const html = renderToStaticMarkup(<SearchTrigger />);
    const name = /aria-label="([^"]*)"/.exec(html)?.[1] ?? "";
    const visible = [...html.matchAll(/<span[^>]*>([^<]*)<\/span>/g)].map((m) => m[1]);
    expect(visible).toEqual(["Search Oakportal", "Ctrl K"]);
    expect(name.startsWith(visible[0])).toBe(true);
    expect(name).toBe(visible.join(" "));
    // Without the space between the two spans, axe reads "OakportalCtrl K" and fails at 1440.
    expect(html).toContain('</span> <span class="kbd">');
  });
});
