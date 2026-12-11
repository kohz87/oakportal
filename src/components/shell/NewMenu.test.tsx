import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NewMenu } from "./NewMenu";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

describe("NewMenu", () => {
  it("is hidden when there is nothing to create", () => {
    expect(renderToStaticMarkup(<NewMenu items={[]} />)).toBe("");
  });

  it("shows the New button when there is something to create", () => {
    const html = renderToStaticMarkup(
      <NewMenu items={[{ label: "Add a company", href: "/companies/new", needs: [] }]} />,
    );
    expect(html).toContain("New");
  });
});
