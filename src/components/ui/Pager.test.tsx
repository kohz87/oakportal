import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pager } from "./Pager";

describe("Pager", () => {
  it("shows the range and total", () => {
    const html = renderToStaticMarkup(<Pager page={2} pageSize={50} total={120} baseHref="/x" noun={["line", "lines"]} />);
    expect(html).toContain("51-100 of 120 lines");
  });
  it("marks a total that is cut off with a plus", () => {
    const html = renderToStaticMarkup(<Pager page={1} pageSize={50} total={2000} more baseHref="/x" noun={["line", "lines"]} />);
    expect(html).toContain("of 2,000+ lines");
  });
  it("uses buttons and no links when the list is paged on the page", () => {
    const html = renderToStaticMarkup(<Pager page={2} pageSize={20} total={60} baseHref="" noun={["company", "companies"]} onPage={() => undefined} />);
    expect(html.match(/<button/g)?.length).toBe(2);
    expect(html).not.toContain("<a ");
  });
  it("keeps both buttons on the last page, so focus is not lost", () => {
    const html = renderToStaticMarkup(<Pager page={3} pageSize={20} total={60} baseHref="" noun={["company", "companies"]} onPage={() => undefined} />);
    expect(html.match(/<button/g)?.length).toBe(2);
    expect(html).toMatch(/aria-disabled="true"[^>]*>Next</);
  });
});

describe("Pager with its own page name", () => {
  it("writes the named page into its links and keeps the other list's page", () => {
    const html = renderToStaticMarkup(<Pager page={1} pageSize={50} total={120} baseHref="/communication?logPage=2" pageParam="emailPage" noun={["email", "emails"]} />);
    expect(html).toContain("/communication?logPage=2&amp;emailPage=2");
  });
});
