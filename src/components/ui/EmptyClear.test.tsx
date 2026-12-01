import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describeEmpty } from "./describe-empty";
import { EmptyClear } from "./EmptyClear";

const firstRun = { title: "No tasks to show", hint: "Create one." };

describe("EmptyClear", () => {
  it("shows nothing for a list that is simply empty", () => {
    expect(renderToStaticMarkup(<EmptyClear empty={describeEmpty({ noun: "tasks", firstRun })} href="/tasks" />)).toBe("");
  });
  it("offers Clear with words matching what is active", () => {
    const html = renderToStaticMarkup(<EmptyClear empty={describeEmpty({ noun: "tasks", search: "zz", filters: ["Overdue"], firstRun })} href="/tasks" />);
    expect(html).toContain("Clear search and filters");
    expect(html).toContain('href="/tasks"');
  });
  it("uses a plain link for the route that clears the company, so it is never prefetched", () => {
    const html = renderToStaticMarkup(<EmptyClear empty={describeEmpty({ noun: "tasks", search: "zz", firstRun })} href="/company-scope/clear?next=%2Ftasks" />);
    expect(html).toContain('href="/company-scope/clear?next=%2Ftasks"');
    expect(html).not.toContain("data-prefetch");
  });
});
