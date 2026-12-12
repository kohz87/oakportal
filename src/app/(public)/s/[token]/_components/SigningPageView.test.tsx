import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LinkContext } from "../_lib/load-link-context";
import { SIGNING_NOTICE_TEXT } from "../_lib/signing-notice";
import { SigningPageView } from "./SigningPageView";

vi.mock("./SignPanel", () => ({ SignPanel: () => null }));

const next = { senderName: "Priya Nair", copyByEmail: false, linkByEmail: false, senderToldOfDecline: false };

function page(state: string, status: string, over: { requiresAccessCode?: boolean; accessVerified?: boolean } = {}) {
  const link = {
    accessVerified: over.accessVerified ?? true,
    session: {
      state,
      envelope: { title: "Share transfer", companyName: "Kopi Lane", certificateId: "OAK-TEST-0001" },
      recipient: { name: "Mei Ling Tan", email: null, status, requiresAccessCode: over.requiresAccessCode ?? false },
    },
  } as unknown as LinkContext;
  return renderToStaticMarkup(<SigningPageView token="made-up" link={link} notice={null} next={next} />);
}

describe("SigningPageView finished pages", () => {
  it("tells a signer who had signed that it is recorded, and names whom to ask", () => {
    const html = page("expired", "SIGNED");
    expect(html).toContain("Your signature is recorded");
    expect(html).toContain("Ask Priya Nair");
    expect(page("expired", "NOTIFIED")).toContain("This link has expired");
  });

  it("asks for a code only on the page that takes one", () => {
    const closed = { requiresAccessCode: true, accessVerified: false };
    expect(page("code", "NOTIFIED", closed)).toContain("Enter the code we email you");
    expect(page("voided", "SIGNED", closed)).not.toContain("Enter the code we email you");
  });

  it("does not claim the sender was told in the banner after a decline", () => {
    expect(SIGNING_NOTICE_TEXT.declined).toBe("Your decline is recorded.");
  });
});
