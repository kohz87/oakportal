import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EnvelopeMoreMenu } from "./EnvelopeMoreMenu";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => children(() => {}),
}));

function render(deliveryMethod: string, canRemind: boolean) {
  const signers = [{ id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", canRemind, locked: false, remindAfter: null }];
  return renderToStaticMarkup(<EnvelopeMoreMenu envelopeId="e1" deliveryMethod={deliveryMethod} items={[]} signers={signers} />);
}

describe("the fix-email item in the envelope menu", () => {
  it("promises a resend only for a waiting signer on email delivery", () => {
    expect(render("EMAIL", true)).toContain("Fix email and resend for Mei Ling Tan");
  });

  it("only fixes the email when the link is handed over or it is not the signer's turn", () => {
    for (const html of [render("SHARE_LINK", true), render("EMAIL", false)]) {
      expect(html).toContain("Fix email for Mei Ling Tan");
      expect(html).not.toContain("resend");
    }
  });
});

describe("the reminder item in the envelope menu", () => {
  it("sends only on email delivery; a shared link gets a named way to copy it", () => {
    expect(render("EMAIL", true)).toContain("Send reminder to Mei Ling Tan");
    const shared = render("SHARE_LINK", true);
    expect(shared).not.toContain("Send reminder to");
    expect(shared).toContain('href="#signing-links"');
    expect(shared).toContain("Copy link for Mei Ling Tan (in Signing links)");
  });
});
