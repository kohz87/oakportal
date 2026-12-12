import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { parseDeadlineSearch } from "../_lib/parse-deadline-search";

vi.mock("@/server/deadlines/get-deadline-calendar", () => ({ getDeadlineCalendar: async () => ({ days: [], truncated: false }) }));
vi.mock("@/server/deadlines/list-deadlines", () => ({ listDeadlines: async () => ({ total: 0 }) }));
vi.mock("../_lib/load-holiday-names", () => ({ loadHolidayNames: async () => new Map() }));
vi.mock("./DeadlineOverdueStrip", () => ({ DeadlineOverdueStrip: () => null }));
vi.mock("./DeadlineCalendarView", () => ({ DeadlineCalendarView: ({ monthInNav }: { monthInNav?: boolean }) => <i data-month-in-nav={String(monthInNav)} /> }));

import { DeadlineCalendarSection } from "./DeadlineCalendarSection";

const render = async (query: Record<string, string>) =>
  renderToStaticMarkup(await DeadlineCalendarSection({ ctx: {} as never, search: parseDeadlineSearch(query), query: {}, todayKey: "2026-12-12" }));

describe("DeadlineCalendarSection", () => {
  it("tells the calendar the month links name the month, and gives them the phone layout class", async () => {
    const html = await render({});
    expect(html).toContain('data-month-in-nav="true"');
    expect(html).toContain('class="tools cal-nav"');
  });

  it("keeps a month title on each card for a From/To range, which has no month links", async () => {
    const html = await render({ from: "2026-12-01", to: "2026-12-31" });
    expect(html).toContain('data-month-in-nav="false"');
    expect(html).not.toContain("cal-nav");
  });
});
