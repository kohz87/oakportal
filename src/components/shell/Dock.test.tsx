import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Dock } from "./Dock";
import type { BadgeInfo } from "./types";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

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
