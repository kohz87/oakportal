import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describeEmpty } from "@/components/ui/describe-empty";
import { DeadlineMatrixView } from "./DeadlineMatrixView";
import { DeadlineTable } from "./DeadlineTable";
import { DeadlineWorkloadView } from "./DeadlineWorkloadView";

const search = { view: "table" as const, page: 1, pending: true };
const empty = describeEmpty({ noun: "deadlines", filters: ["Pending filing"], firstRun: { title: "No deadlines yet", hint: "x" } });
const clearHref = "/deadlines?view=table";

describe("deadline empty states name the active filters", () => {
  it("shows the table's empty state with the filter named and a Clear button", () => {
    const html = renderToStaticMarkup(
      <DeadlineTable rows={[]} sort={{ current: undefined, baseHref: "/deadlines?view=table", presorted: true }} empty={empty} clearHref={clearHref} />,
    );
    expectTailored(html);
  });

  it("shows the matrix's empty state with the filter named and a Clear button", () => {
    const html = renderToStaticMarkup(
      <DeadlineMatrixView
        data={{ companies: [], columns: [], cells: {}, truncated: false }}
        search={{ ...search, view: "matrix" }}
        empty={empty}
        clearHref={clearHref}
      />,
    );
    expectTailored(html);
  });

  it("shows the workload's empty state with the filter named and a Clear button", () => {
    const html = renderToStaticMarkup(
      <DeadlineWorkloadView data={{ owners: [], truncated: false }} search={{ ...search, view: "workload" }} empty={empty} clearHref={clearHref} />,
    );
    expectTailored(html);
  });
});

function expectTailored(html: string) {
  expect(html).toContain("No deadlines match Pending filing");
  expect(html).toContain("Clear filter");
  expect(html).toContain('href="/deadlines?view=table"');
  expect(html).not.toContain("clear the dates");
  expect(html).not.toContain("No deadlines yet");
  expect(html).not.toContain("No open deadlines");
}
