import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewMenu } from "./NewMenu";

const seen = vi.hoisted(() => ({ open: false, pathname: "/", search: "" }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  usePathname: () => seen.pathname,
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(seen.search),
}));
// The menu only draws its links when open, so a test can open it.
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useState: (initial: unknown) => react.useState(initial === false && seen.open ? true : initial) };
});

describe("NewMenu", () => {
  beforeEach(() => {
    seen.open = false;
    seen.pathname = "/";
    seen.search = "";
  });

  it("is hidden when there is nothing to create", () => {
    expect(renderToStaticMarkup(<NewMenu items={[]} />)).toBe("");
  });

  it("shows the New button when there is something to create", () => {
    const html = renderToStaticMarkup(
      <NewMenu items={[{ label: "Add a company", href: "/companies/new", needs: [] }]} />,
    );
    expect(html).toContain("New");
  });

  it("carries the company and the way back into the e-sign wizard", () => {
    seen.open = true;
    seen.pathname = "/companies/c1";
    seen.search = "tab=signing";
    const html = renderToStaticMarkup(
      <NewMenu items={[{ label: "Prepare an e-sign envelope", href: "/documents/esigning/new", needs: [] }]} />,
    );
    expect(html).toContain('href="/documents/esigning/new?company=c1&amp;back=%2Fcompanies%2Fc1%3Ftab%3Dsigning"');
  });
});
