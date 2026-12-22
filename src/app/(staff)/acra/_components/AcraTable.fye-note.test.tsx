import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AcraTable } from "./AcraTable";

const state = vi.hoisted(() => ({ visible: ["uen", "entityName"] as string[] }));

vi.mock("next/navigation", () => ({ usePathname: () => "/acra", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, replace() {} }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<Record<string, unknown>>()), useColumnVisibility: () => [state.visible, () => {}] }));

const sort = { current: undefined, baseHref: "/acra" };

describe("the calculated FYE column", () => {
  // Tester feedback NF1: no line of explanation under the table; the heading still says the year end is calculated.
  it("shows no note under the table, and keeps the FYE (calculated) heading", () => {
    state.visible = ["uen", "entityName", "fye"];
    const html = renderToStaticMarkup(<AcraTable rows={[]} search={null} sort={sort} emptyText="None" />);
    expect(html).toContain("FYE (calculated)");
    expect(html).not.toContain("extension of time");
    expect(html).not.toContain("worked back");
  });
});
