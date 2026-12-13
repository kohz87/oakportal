import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CopyAllLinksButton } from "./CopyAllLinksButton";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/get-all-recipient-links-action", () => ({ getAllRecipientLinksAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: () => {} }),
}));

describe("CopyAllLinksButton", () => {
  it("renders the button and no link", () => {
    const html = renderToStaticMarkup(<CopyAllLinksButton envelopeId="e1" />);
    expect(html).toContain("Copy all links");
    expect(html).not.toContain("https://");
    expect(html).not.toContain("Signing links");
  });
});
