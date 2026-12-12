import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describeEmpty } from "@/components/ui/describe-empty";
import { DeadlineWorkloadView } from "./DeadlineWorkloadView";

describe("DeadlineWorkloadView rows", () => {
  it("links each owner to the open table with the current filters, and No owner to the no-owner filter", () => {
    const data = {
      truncated: false,
      owners: [
        { ownerId: null, ownerName: "No owner", open: 2, overdue: 1, weeks: [] },
        { ownerId: "u1", ownerName: "Mei Ling Tan", open: 1, overdue: 0, weeks: [] },
      ],
    };
    const html = renderToStaticMarkup(
      <DeadlineWorkloadView
        data={data}
        search={{ view: "workload", page: 1, status: "COMPLETED", from: "2026-01-01", rules: ["SG_ECI"] }}
        empty={describeEmpty({ noun: "deadlines", firstRun: { title: "No open deadlines", hint: "Nothing is waiting on an owner." } })}
        clearHref="/deadlines?view=workload"
      />,
    );
    expect(html).toContain('href="/deadlines?view=table&amp;status=OPEN&amp;ownerId=none&amp;rules=eci"');
    expect(html).toContain('href="/deadlines?view=table&amp;status=OPEN&amp;ownerId=u1&amp;rules=eci"');
  });

  it("gives each row an accessible name made of its visible text", () => {
    const data = { truncated: false, owners: [{ ownerId: "u1", ownerName: "Mei Ling Tan", open: 3, overdue: 1, weeks: [] }] };
    const html = renderToStaticMarkup(
      <DeadlineWorkloadView data={data} search={{ view: "workload", page: 1 }} empty={describeEmpty({ noun: "deadlines", firstRun: { title: "None", hint: "None" } })} clearHref="/deadlines?view=workload" />,
    );
    const row = html.match(/<a [^>]*class="wl-row"[^>]*>/)![0];
    expect(row).not.toContain("aria-label");
    expect(html).toContain('Mei Ling Tan</b> <span class="wl-count">3 open, 1 overdue</span>');
    expect(html).toContain('class="bar" aria-hidden="true"');
  });
});
