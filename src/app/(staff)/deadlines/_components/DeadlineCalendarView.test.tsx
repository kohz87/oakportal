import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/ui", () => ({ Card: ({ children }: { children: React.ReactNode }) => <section>{children}</section> }));
import { parseDeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineCalendarView } from "./DeadlineCalendarView";

const item = (id: string) => ({ id, ruleCode: "AR", ruleName: "Annual return", companyName: "Kopi Lane Holdings Pte. Ltd.", status: "OPEN", unconfirmed: false });

describe("DeadlineCalendarView on a phone", () => {
  it("gives each day with deadlines a labelled count the narrow layout shows in place of the bars", () => {
    const html = renderToStaticMarkup(
      <DeadlineCalendarView
        data={{ days: [{ day: "2026-12-15", total: 3, open: 3, ids: ["a", "b", "c"], items: [item("a"), item("b"), item("c")] }], truncated: false }}
        months={["2026-12"]}
        search={parseDeadlineSearch({})}
        holidays={new Map([["2026-12-25", "Christmas Day"]])}
        todayKey="2026-12-01"
      />,
    );
    expect(html).toContain('<span class="cal-count"><span aria-hidden="true">3</span><span class="sr-only"> 3 deadlines</span></span>');
    expect(html).toContain("Christmas Day");
  });

  it("marks today, and names a holiday in the day's hover text too", () => {
    const html = renderToStaticMarkup(
      <DeadlineCalendarView
        data={{ days: [], truncated: false }}
        months={["2026-12"]}
        search={parseDeadlineSearch({})}
        holidays={new Map([["2026-12-25", "Christmas Day"]])}
        todayKey="2026-12-01"
      />,
    );
    expect(html).toContain('class="cal-day today" title="Today" aria-current="date"');
    expect(html).toContain('class="cal-day hol" title="Christmas Day"');
    expect(html.match(/aria-current="date"/g)).toHaveLength(1);
  });
});
