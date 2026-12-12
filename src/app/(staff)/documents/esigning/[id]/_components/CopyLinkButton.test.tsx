import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CopyLinkButton } from "./CopyLinkButton";

vi.mock("../actions/get-recipient-link-action", () => ({ getRecipientLinkAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: vi.fn() }),
}));

const NAME = "Mei Ling Tan";

describe("the copy link button", () => {
  it("names the signer on its default label", () => {
    const html = renderToStaticMarkup(<CopyLinkButton envelopeId="e1" recipientId="r1" name={NAME} />);
    expect(html).toContain("Copy link for " + NAME);
  });

  it("uses a given label instead of the default", () => {
    const html = renderToStaticMarkup(<CopyLinkButton envelopeId="e1" recipientId="r1" name={NAME} label="Copy new link for Mei Ling Tan" />);
    expect(html).toContain("Copy new link for Mei Ling Tan");
    expect(html).not.toContain("Copy link for Mei Ling Tan");
  });
});
