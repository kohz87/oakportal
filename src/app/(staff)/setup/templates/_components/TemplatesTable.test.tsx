import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TemplatesTable } from "./TemplatesTable";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/templates", useSearchParams: () => new URLSearchParams() }));

describe("TemplatesTable", () => {
  it("says what clicking a row does, as a Generate | Edit switch with Generate chosen first", () => {
    const html = renderToStaticMarkup(<TemplatesTable rows={[]} toolbar={null} />);
    expect(html).toContain("Click a row to:");
    expect(html).toMatch(/role="tab" aria-selected="true" class="on">Generate/);
    expect(html).toMatch(/role="tab" aria-selected="false">Edit/);
    expect(html).not.toContain("Switch to editing");
    expect(html).not.toContain("Rows open the editor");
  });
});
