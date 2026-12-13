import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignerActions, type SignerActionsProps } from "./SignerActions";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/resend-recipient-action", () => ({ resendRecipientAction: vi.fn() }));
vi.mock("../actions/send-new-link-action", () => ({ sendNewLinkAction: vi.fn() }));
vi.mock("../actions/unlock-recipient-action", () => ({ unlockRecipientAction: vi.fn() }));
vi.mock("../actions/fix-recipient-email-action", () => ({ fixRecipientEmailAction: vi.fn() }));
vi.mock("../actions/get-recipient-link-action", () => ({ getRecipientLinkAction: vi.fn() }));
// The menu's items are marked, so a test can tell what is in the row from what is behind "…".
vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => <menu>{children(() => {})}</menu>,
  useToast: () => ({ toast: () => {} }),
}));

const signer = { id: "r1", name: "Mei Ling Tan", email: "mei.ling@kopi.example", locked: false, remindAfter: null };

function render(overrides: Partial<SignerActionsProps>) {
  const html = renderToStaticMarkup(
    <SignerActions
      envelopeId="e1"
      signer={signer}
      row={{ kind: "copy" }}
      emails={false}
      waiting
      turnHeld={false}
      mailProblem={false}
      deliveryMethod="SHARE_LINK"
      {...overrides}
    />,
  );
  return { html, row: html.split("<menu>")[0] ?? "", menu: html.split("<menu>")[1]?.split("</menu>")[0] ?? "" };
}

describe("SignerActions", () => {
  it("offers Copy link, naming the signer, for a shared link", () => {
    const { html, row } = render({});
    expect(row).toContain('aria-label="Copy link for Mei Ling Tan"');
    expect(html).not.toContain("Send again to");
  });

  it("offers Send again for an emailed waiting signer, and a plain Copy link item in the menu", () => {
    const { row, menu } = render({ emails: true, deliveryMethod: "EMAIL" });
    expect(row).toContain('aria-label="Send again to Mei Ling Tan"');
    expect(row).not.toContain("Copy link");
    expect(menu).toContain('<button type="button">Copy link</button>');
  });

  it("puts Copy link in the row when the signer's email did not arrive, with Send again in the menu", () => {
    const { row, menu } = render({ emails: true, deliveryMethod: "EMAIL", mailProblem: true });
    expect(row).toContain('aria-label="Copy link for Mei Ling Tan"');
    expect(menu).toContain(">Send again</button>");
    expect(menu).not.toContain("Copy link");
  });

  it("gives no Send again when the signer is not emailed", () => {
    expect(render({ emails: false, deliveryMethod: "EMAIL" }).html).not.toContain(">Send again<");
  });

  it("names a new link by how it goes out", () => {
    const unavailable = { kind: "unavailable" as const, recovery: "new-link" as const };
    expect(render({ row: unavailable, emails: true, deliveryMethod: "EMAIL" }).menu).toContain("Email new link");
    expect(render({ row: unavailable, emails: false }).menu).toContain("Make new link");
  });

  it("offers Unlock only when the signer is locked", () => {
    expect(render({}).html).not.toContain("Unlock");
    expect(render({ signer: { ...signer, locked: true } }).menu).toContain("Unlock");
  });

  it("gives a signed or declined signer nothing to do", () => {
    expect(render({ row: { kind: "signed" } }).html).toBe("");
    expect(render({ row: { kind: "declined" } }).html).toBe("");
  });

  it("offers only Unlock for a signer who has signed and is locked out of their files", () => {
    const { row, menu } = render({ row: { kind: "signed" }, waiting: false, signer: { ...signer, locked: true } });
    expect(menu).toContain(">Unlock</button>");
    expect(menu.match(/<button/g)).toHaveLength(1);
    expect(row).not.toContain("<button type=\"button\" class=\"btn");
  });

  it("keeps the send-again reason when the signer can be reminded later", () => {
    const { html } = render({ emails: true, deliveryMethod: "EMAIL", signer: { ...signer, remindAfter: "13 Dec 2026, 10:00 SGT" } });
    expect(html).toContain("Can be sent again after 13 Dec 2026, 10:00 SGT");
  });
});
