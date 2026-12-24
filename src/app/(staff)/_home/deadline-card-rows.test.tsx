import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { HomeItem, HomeSource } from "@/server/home/home-item";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children?: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { HomeDayGroups } from "./HomeDayGroups";
import { NeedAFixCard } from "./NeedAFixCard";

vi.mock("./HomeJobScoreTag", () => ({ HomeJobScoreTag: () => null }));

// A deadline row as the Home loaders give it: company first in the title.
const item = (source: HomeSource): HomeItem => ({
  id: "d1",
  source,
  title: "Kopi Lane Holdings Pte. Ltd. · Annual general meeting (AGM)",
  context: "Corporate Secretarial Services",
  href: "/deadlines",
  tone: "red",
  companyId: "c1",
  companyName: "Kopi Lane Holdings Pte. Ltd.",
  dayKey: "2026-06-30",
  pill: null,
  scoreDrafted: false,
  filing: { rule: "Annual general meeting (AGM)", periodKey: "FY2025", ruleCode: "SG_AGM_DUE" },
});

const TITLE = ">AGM, FY 2025</b>";

// Both Home cards show the filing first on a deadline row.
describe("Home deadline card rows", () => {
  it("names the filing first on a late row under Need a fix", () => {
    const html = renderToStaticMarkup(<NeedAFixCard section={{ count: 1, items: [item("overdue-deadline")] }} connected={false} hasTop />);
    expect(html).toContain(TITLE);
    expect(html).toContain("Was due 30 Jun 2026 · Kopi Lane Holdings");
  });

  it("names the filing first on a row due this week", () => {
    const html = renderToStaticMarkup(<HomeDayGroups groups={[{ dayKey: "2026-06-30", items: [item("week-deadline")] } as never]} connected={false} />);
    expect(html).toContain(TITLE);
    expect(html).toContain("Due 30 Jun 2026 · Kopi Lane Holdings");
  });
});
