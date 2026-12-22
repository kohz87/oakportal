import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { loadDockBadges } from "@/app/(staff)/_shared/load-dock-badges";
import { loadTabCounts } from "@/app/(staff)/_shared/load-tab-counts";
import { getTaskCounts } from "@/server/tasks/get-task-counts";
import { Dock } from "./Dock";
import type { BadgeInfo } from "./types";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/app/(staff)/_shared/load-tab-counts", () => ({ loadTabCounts: vi.fn() }));
vi.mock("@/server/automations/count-runs-needing-attention", () => ({ countRunsNeedingAttention: vi.fn().mockResolvedValue(0) }));
vi.mock("@/server/tasks/get-task-counts", () => ({ getTaskCounts: vi.fn() }));

describe("Dock work badge", () => {
  it("opens the target the badge gives, when it has one", () => {
    const work: BadgeInfo & { href?: string } = { count: 2, tone: "red", href: "/tasks?quick=overdue" };
    expect(renderToStaticMarkup(<Dock badges={{ work }} />)).toContain('href="/tasks?quick=overdue"');
  });

  it("opens the Work section's first page when the badge has no target", () => {
    const work: BadgeInfo = { count: 2, tone: "red" };
    expect(renderToStaticMarkup(<Dock badges={{ work }} />)).toContain('href="/tasks"');
  });

  it("opens the Work section's first page with no badges", () => {
    expect(renderToStaticMarkup(<Dock />)).toContain('href="/tasks"');
  });
});

describe("Dock work badge from the loaded counts", () => {
  it.each([
    ["only tasks are late", 0, 2, "/tasks?quick=overdue"],
    ["only filings are late", 3, 0, "/deadlines?overdue=1"],
    ["tasks and filings are both late", 3, 2, "/deadlines?overdue=1"],
  ])("opens the right list when %s", async (_case, filings, tasks, href) => {
    vi.mocked(loadTabCounts).mockResolvedValue({ overdue: filings, envelopes: 0, envelopeAttention: 0, forms: 0, intake: 0, mcp: 0 });
    vi.mocked(getTaskCounts).mockResolvedValue({ open: tasks, mine: 0, dueThisWeek: 0, waitingOnClient: 0, overdue: tasks });
    const html = renderToStaticMarkup(<Dock badges={await loadDockBadges({} as never)} />);
    expect(html).toContain('href="' + href + '"');
  });
});
