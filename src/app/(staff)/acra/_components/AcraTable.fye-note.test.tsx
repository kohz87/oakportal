import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AcraTable } from "./AcraTable";

const state = vi.hoisted(() => ({ visible: ["uen", "entityName"] as string[] }));

vi.mock("next/navigation", () => ({ usePathname: () => "/acra", useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push() {}, replace() {} }) }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<Record<string, unknown>>()), useColumnVisibility: () => [state.visible, () => {}] }));

const sort = { current: undefined, baseHref: "/acra" };

describe("the calculated FYE note under the ACRA table", () => {
  // Regression: a company with an extension of time showed a wrong year end with nothing on screen to say why.
  it("warns about an extension of time while the FYE column is shown, and not otherwise", () => {
    state.visible = ["uen", "entityName", "fye"];
    expect(renderToStaticMarkup(<AcraTable rows={[]} search={null} sort={sort} emptyText="None" />)).toContain("extension of time");
    state.visible = ["uen", "entityName"];
    expect(renderToStaticMarkup(<AcraTable rows={[]} search={null} sort={sort} emptyText="None" />)).not.toContain("extension of time");
  });
});
