import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningLinksCard } from "./SigningLinksCard";

vi.mock("../actions/get-recipient-link-action", () => ({ getRecipientLinkAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  useToast: () => ({ toast: vi.fn() }),
}));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));

// Four signers in sequence: a signed one, one waiting with a link, one waiting with no link, and one queued behind them.
const recipients = [
  { id: "a", name: "Ahmad Faiz", type: "SIGNER", role: "Director", status: "SIGNED", signingOrder: 1, signingGroup: null, linkAvailable: true, email: "ahmad.faiz@kopi.example", sessionVersion: 0 },
  { id: "b", name: "Siti Rahman", type: "SIGNER", role: "Signer", status: "NOTIFIED", signingOrder: 2, signingGroup: null, linkAvailable: true, email: "siti.rahman@kopi.example", sessionVersion: 0 },
  { id: "c", name: "Wei Jie", type: "SIGNER", role: "Signer", status: "NOTIFIED", signingOrder: 2, signingGroup: null, linkAvailable: false, email: "wei.jie@kopi.example", sessionVersion: 0 },
  { id: "d", name: "Lim Hui Min", type: "SIGNER", role: "Signer", status: "QUEUED", signingOrder: 3, signingGroup: null, linkAvailable: false, email: "hui.min@kopi.example", sessionVersion: 0 },
];

function render(deliveryMethod: string) {
  const envelope = { id: "e1", signingOrder: "SEQUENTIAL", recipients };
  return renderToStaticMarkup(<SigningLinksCard envelope={envelope as never} deliveryMethod={deliveryMethod} />);
}

describe("the Signing links card", () => {
  it("lists every signer, with what is true for each", () => {
    const html = render("EMAIL");
    for (const name of ["Ahmad Faiz", "Siti Rahman", "Wei Jie", "Lim Hui Min"]) expect(html).toContain(name);
    expect(html).toContain("Signed");
    expect(html).toContain("Copy link for Siti Rahman");
    expect(html).toContain("Link unavailable");
    expect(html).toContain("Email a new link to Wei Jie");
    expect(html).toContain("Waiting for");
  });

  it("offers a plain make-new-link action for a share-link envelope", () => {
    const html = render("SHARE_LINK");
    expect(html).toContain("Make a new link for Wei Jie");
    expect(html).not.toContain("Email a new link to Wei Jie");
  });
});
