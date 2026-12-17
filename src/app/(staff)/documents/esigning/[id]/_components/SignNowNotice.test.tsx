import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import { SignNowNotice } from "./SignNowNotice";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("../actions/start-sign-now-action", () => ({ startSignNowAction: vi.fn() }));

const withSaved: SelfSign = { recipientId: "zzRecipientA", signatureBoxes: 1, initialsBoxes: 0, hasSignature: true, hasInitials: false, canUseSaved: true };
const render = (selfSign: SelfSign) => renderToStaticMarkup(<SignNowNotice envelopeId="zzEnvelope1" selfSign={selfSign} />);

describe("SignNowNotice", () => {
  it("has the heading and the signer line", () => {
    const markup = render(withSaved);
    expect(markup).toContain("<h2>It is your turn to sign</h2>");
    expect(markup).toContain("You are a signer on this envelope.");
  });

  it("offers the saved signature and sign now when a saved signature exists", () => {
    const markup = render(withSaved);
    expect(markup).toContain("Sign with my saved signature");
    expect(markup).toContain("Sign now");
  });

  it("offers sign now and a link to save a signature when none is saved", () => {
    const markup = render({ ...withSaved, hasSignature: false, canUseSaved: false });
    expect(markup).not.toContain("Sign with my saved signature");
    expect(markup).toContain("Sign now");
    expect(markup).toContain('href="/profile/signature"');
  });

  it("has no Later choice, because nothing is open to dismiss", () => {
    expect(render(withSaved)).not.toContain("Later");
  });
});
