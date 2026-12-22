import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pager } from "./Pager";
import { PagerJump } from "./PagerJump";
import { findElement } from "../../../tests/helpers/find-element";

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
    expect(html.match(/<button/g)?.length).toBe(3);
    expect(html).not.toContain("<a ");
  });
  it("keeps both buttons on the last page, so focus is not lost", () => {
    const html = renderToStaticMarkup(<Pager page={3} pageSize={20} total={60} baseHref="" noun={["company", "companies"]} onPage={() => undefined} />);
    expect(html.match(/<button/g)?.length).toBe(3);
    expect(html).toMatch(/aria-disabled="true"[^>]*>Next</);
  });
});

describe("Pager, long lists", () => {
  it("writes every number the same way", () => {
    const html = renderToStaticMarkup(<Pager page={9409} pageSize={50} total={470426} baseHref="/x" noun={["record", "records"]} />);
    expect(html).toContain("470,401-470,426 of 470,426 records · page 9,409 of 9,409");
  });
});

describe("Pager with its own page name", () => {
  it("writes the named page into its links and keeps the other list's page", () => {
    const html = renderToStaticMarkup(<Pager page={1} pageSize={50} total={120} baseHref="/communication?logPage=2" pageParam="emailPage" noun={["email", "emails"]} />);
    expect(html).toContain("/communication?logPage=2&amp;emailPage=2");
  });
});

describe("Pager, jump to a page", () => {
  it("offers the jump on a list of links and on a list paged on the page", () => {
    const links = renderToStaticMarkup(<Pager page={2} pageSize={50} total={120} baseHref="/x?q=kopi" noun={["line", "lines"]} />);
    const buttons = renderToStaticMarkup(<Pager page={2} pageSize={50} total={120} baseHref="" noun={["line", "lines"]} onPage={() => undefined} />);
    expect(links).toContain("Go to page");
    expect(buttons).toContain("Go to page");
  });
  it("gives the jump the same filters, page name, scroll setting and number of pages as the links", () => {
    const tree = Pager({ page: 9, pageSize: 50, total: 120, baseHref: "/x?q=kopi", pageParam: "logPage", scroll: false, noun: ["line", "lines"] });
    expect(findElement<object>(tree, PagerJump)?.props).toMatchObject({ current: 3, pageCount: 3, baseHref: "/x?q=kopi", pageParam: "logPage", scroll: false });
  });
  it("has no jump when everything fits on one page", () => {
    expect(renderToStaticMarkup(<Pager page={1} pageSize={50} total={50} baseHref="/x" noun={["line", "lines"]} />)).toBe("");
  });
});
