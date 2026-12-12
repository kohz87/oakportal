import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ConsentPanel } from "./ConsentPanel";

const page = vi.hoisted(() => ({ live: false }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  // The server's snapshot until the page is live, then the browser's.
  useSyncExternalStore: (_subscribe: unknown, client: () => unknown, server: () => unknown) => (page.live ? client() : server()),
}));

describe("ConsentPanel", () => {
  const box = () => renderToStaticMarkup(<ConsentPanel token="made-up" documents={["Share transfer.pdf"]} consentText="I agree to sign." />).match(/<input type="checkbox"[^>]*>/)?.[0] ?? "";

  it("keeps I agree off while the page is still loading, so an early tick cannot be lost", () => {
    page.live = false;
    expect(box()).toContain("disabled");
  });

  it("turns I agree on once the page is ready", () => {
    page.live = true;
    expect(box()).not.toBe("");
    expect(box()).not.toContain("disabled");
  });
});
