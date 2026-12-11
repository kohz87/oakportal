import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ICONS } from "@/components/ui/icons";
import { TopBarPickers } from "./TopBarPickers";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

describe("TopBarPickers", () => {
  it("uses the filter icon, not the Clients icon, on the narrow-screen company button", () => {
    const html = renderToStaticMarkup(
      <TopBarPickers summary="All companies" filtered={false} hasWorkspaces={false}>
        x
      </TopBarPickers>,
    );
    expect(html).toContain(ICONS.filter);
    expect(html).not.toContain(ICONS.clients);
  });
});
