import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { LinkContext } from "../_lib/load-link-context";
import { SIGNING_NOTICE_TEXT, type SigningNoticeCode } from "../_lib/signing-notice";
import { SigningPageView } from "./SigningPageView";

vi.mock("./SignPanel", () => ({ SignPanel: () => null }));
vi.mock("./ClearSavedAnswers", () => ({ ClearSavedAnswers: () => null }));

const next = { senderName: "Priya Nair", copyByEmail: false, linkByEmail: false, senderToldOfDecline: false };

function page(state: string, status: string, over: { requiresAccessCode?: boolean; accessVerified?: boolean; notice?: SigningNoticeCode; consentedAt?: Date } = {}) {
  const link = {
    accessVerified: over.accessVerified ?? true,
    session: {
      state,
      envelope: { title: "Share transfer", companyName: "Kopi Lane", certificateId: "OAK-TEST-0001" },
      documents: [{ fileName: "Share transfer.pdf" }],
      recipient: { name: "Mei Ling Tan", email: null, status, requiresAccessCode: over.requiresAccessCode ?? false, consentedAt: over.consentedAt ?? null },
    },
  } as unknown as LinkContext;
  return renderToStaticMarkup(<SigningPageView token="made-up" link={link} notice={over.notice ?? null} next={next} />);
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

describe("SigningPageView steps before and around signing", () => {
  it("lists the documents, holds Continue until I agree, and offers Decline at consent", () => {
    const html = page("consent", "VIEWED");
    expect(html).toContain("Share transfer.pdf");
    expect(html).toContain("I agree");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*type="submit"[^>]*>Continue/);
    expect(html).toContain("Decline to sign");
  });
  it("says plainly that signing needs JavaScript", () => {
    expect(page("sign", "VIEWED")).toContain("Signing needs JavaScript");
    expect(page("consent", "VIEWED")).toContain("Signing needs JavaScript");
    expect(page("code", "VIEWED")).not.toContain("Signing needs JavaScript");
  });
  it("titles a lapsed session on the code page", () => {
    const closed = { requiresAccessCode: true, accessVerified: false, consentedAt: new Date() };
    const html = page("code", "VIEWED", { ...closed, notice: "session" });
    expect(html).toContain("Your session ended");
    expect(html).toContain("Get a new code below to carry on.");
    // A plain reload after the lapse says it too; a first visit does not.
    expect(page("code", "VIEWED", closed)).toContain("Your session ended");
    expect(page("code", "VIEWED", { ...closed, consentedAt: undefined })).not.toContain("Your session ended");
    // Another notice has the floor: the code was sent.
    expect(page("code", "VIEWED", { ...closed, notice: "code-sent" })).not.toContain("Your session ended");
  });
  it("offers Check again while a signature is waiting on others, but not after a cancel", () => {
    expect(page("waiting", "PENDING")).toContain("Check again");
    expect(page("signed", "SIGNED")).toContain("Check again");
    expect(page("voided", "SIGNED")).not.toContain("Check again");
  });

  it("keeps Decline to sign and Check again as short buttons, not stretched across the card", () => {
    expect(page("consent", "VIEWED")).toMatch(/class="acts sgn-again"><button[^>]*>Decline to sign/);
    expect(page("waiting", "PENDING")).toMatch(/class="acts sgn-again"><a class="btn"[^>]*>Check again/);
  });
});
