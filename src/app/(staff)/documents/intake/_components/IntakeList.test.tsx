import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { IntakeListItem } from "@/server/intake/list-intake-items";
import { IntakeList } from "./IntakeList";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => new URLSearchParams(), usePathname: () => "/" }));

// The row of an agent's task, with what a test changes in it.
function html(over: Partial<IntakeListItem>): string {
  const item: IntakeListItem = {
    id: "p1", kind: "AGENT", title: "New task: Hold the FY2025 AGM", sourceName: "Score", linkedByAutomation: null, createdAt: new Date("2026-12-24T02:00:00Z"),
    resource: "tasks", companyName: null, about: null, fieldCount: 0, ...over,
  };
  return renderToStaticMarkup(<IntakeList items={[item]} selectedId={null} source={null} page={1} pageSize={50} total={1} />);
}

describe("a row of the intake list", () => {
  it("says what an agent's proposal is and whom it is about, with no count of no fields", () => {
    const out = html({ about: "ZZ UX TEST Pte. Ltd.", companyName: "ZZ UX TEST Pte. Ltd." });
    expect(out).toContain("New task: Hold the FY2025 AGM");
    expect(out).toContain("ZZ UX TEST");
    expect(out).not.toContain("0 fields");
  });
  it("says so when the record cannot be shown", () => {
    expect(html({ about: "A company you do not have access to" })).toContain("A company you do not have access to");
  });
  it("keeps the count for the items that have fields", () => {
    expect(html({ kind: "FORM", title: "KYC form", companyName: "ZZ UX TEST Pte. Ltd.", fieldCount: 3 })).toMatch(/ZZ UX TEST.* · 3 fields/);
  });
});
