import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineActiveFilters } from "./DeadlineActiveFilters";

// The href of the first link whose markup contains the given text, with &amp; read back as &.
function hrefOf(html: string, text: string): string | undefined {
  const anchor = (html.match(/<a\b[\s\S]*?<\/a>/g) ?? []).find((link) => link.includes(text));
  const href = anchor?.match(/href="([^"]*)"/)?.[1];
  return href?.replace(/&amp;/g, "&");
}

describe("DeadlineActiveFilters", () => {
  it("gives each filter its own chip that clears only that filter", () => {
    const search: DeadlineSearch = { view: "table", page: 2, status: "OPEN", unconfirmed: true, check: true };
    const html = renderToStaticMarkup(<DeadlineActiveFilters search={search} companies={[]} owners={[]} />);
    expect(hrefOf(html, "Remove filter: To be confirmed<")).toBe("/deadlines?view=table&status=OPEN&check=1");
    expect(hrefOf(html, "Remove filter: Date to check<")).toBe("/deadlines?view=table&status=OPEN&unconfirmed=1");
    expect(hrefOf(html, "Remove filter: Status: Open<")).toBe("/deadlines?view=table&unconfirmed=1&check=1");
  });

  it("clears the pending filter with its own chip, and Clear filters drops it from the address too", () => {
    const search: DeadlineSearch = { view: "table", page: 1, pending: true };
    const html = renderToStaticMarkup(<DeadlineActiveFilters search={search} companies={[]} owners={[]} />);
    expect(hrefOf(html, "Remove filter: Pending filing<")).toBe("/deadlines?view=table");
    expect(hrefOf(html, ">Clear filters<")).toBe("/deadlines?view=table");
    const withRules = renderToStaticMarkup(<DeadlineActiveFilters search={{ ...search, rules: ["SG_ECI"] }} companies={[]} owners={[]} />);
    expect(hrefOf(withRules, ">Clear filters<")).toBe("/deadlines?view=table&rules=eci");
  });

  for (const view of ["matrix", "workload"] as const) {
    it(`has no From or To chip in the ${view} view, which ignores dates, but keeps the no-owner chip`, () => {
      const search: DeadlineSearch = { view, page: 1, from: "2026-11-01", to: "2026-11-30", ownerId: "none" };
      const html = renderToStaticMarkup(<DeadlineActiveFilters search={search} companies={[]} owners={[]} />);
      expect(html).not.toContain("Remove filter: From");
      expect(html).not.toContain("Remove filter: To ");
      expect(html).toContain("Remove filter: No owner");
    });
  }

  for (const view of ["table", "calendar"] as const) {
    it(`has From and To chips in the ${view} view, which use dates`, () => {
      const search: DeadlineSearch = { view, page: 1, from: "2026-11-01", to: "2026-11-30", ownerId: "none" };
      const html = renderToStaticMarkup(<DeadlineActiveFilters search={search} companies={[]} owners={[]} />);
      expect(html).toContain("Remove filter: From ");
      expect(html).toContain("Remove filter: To ");
    });
  }
});
