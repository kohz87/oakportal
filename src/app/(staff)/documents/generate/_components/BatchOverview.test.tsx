import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { BatchOverview } from "./BatchOverview";

const page = (companies: number, documents: number) => {
  const ids = (of: string, count: number) => Array.from({ length: count }, (_, at) => of + at);
  const html = renderToStaticMarkup(<BatchOverview companyIds={ids("c", companies)} templateIds={ids("t", documents)} companyName={(id) => "ZZ " + id} templateName={(id) => "ZZ " + id} stateOf={() => ({ kind: "done", word: "Complete", count: 0 })} at={{ companyId: "c0", templateId: "t0" }} onGo={vi.fn()} />);
  return { ways: html.match(/class="ov-cell/g)?.length ?? 0, stops: html.match(/<button(?![^>]*tabindex)[^>]*class="ov-cell/g)?.length ?? 0, html };
};

// It is the only way from one document to another: there are no tabs under it.
it("leads to every document of the company on the screen, however many there are", () => {
  expect(page(1, 2).ways).toBe(2);
  expect(page(1, 30).ways).toBe(30);
  expect(page(2, 3).ways).toBe(3);
  expect(page(20, 3).ways).toBe(3);
});

it("in a big batch Tab stops at one document of what is shown, and the rest is one press away", () => {
  const { stops, html } = page(20, 3);
  expect(stops).toBe(1);
  expect(html).toMatch(/aria-expanded="false"[^>]*aria-label="Show all companies"/);
});

it("one document alone has no overview", () => {
  expect(page(1, 1).html).toBe("");
});
