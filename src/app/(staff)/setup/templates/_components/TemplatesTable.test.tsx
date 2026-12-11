import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TemplatesTable } from "./TemplatesTable";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/setup/templates", useSearchParams: () => new URLSearchParams() }));

describe("TemplatesTable", () => {
  it("says what clicking a row does, as a Use template | Edit template switch with Use template chosen first", () => {
    const html = renderToStaticMarkup(<TemplatesTable rows={[]} toolbar={null} />);
    expect(html).toContain("Click a row to:");
    expect(html).toMatch(/role="tab" aria-selected="true" class="on">Use template/);
    expect(html).toMatch(/role="tab" aria-selected="false">Edit template/);
    expect(html).not.toContain("Switch to editing");
    expect(html).not.toContain("Rows open the editor");
  });

  it("names the category when it leaves the list empty", () => {
    const html = renderToStaticMarkup(<TemplatesTable rows={[]} toolbar={null} category="RESOLUTION" />);
    expect(html).toContain("No templates match Category: Resolution");
    expect(html).toContain("Clear filter");
  });
});
