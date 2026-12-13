import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LinkNotWorkingPage from "@/app/(public)/verify/link-not-working/page";
import { DeclineDialog } from "../_components/DeclineDialog";
import { SignerHeader } from "../_components/SignerHeader";
import { type FinishedFacts, finishedText } from "./finished-text";

const base: FinishedFacts = {
  state: "signed",
  signed: false,
  senderName: "Priya Nair",
  copyByEmail: false,
  linkByEmail: false,
  senderToldOfDecline: false,
};
const text = (f: Partial<FinishedFacts>) => finishedText({ ...base, ...f })[1];

describe("finishedText", () => {
  it("asks for a copy from the sender when no copy is planned by email", () => {
    expect(text({ state: "signed" })).toContain("ask Priya Nair");
    expect(text({ state: "signed" })).not.toContain("We will email");
  });
  it("promises a copy by email only when one is planned", () => {
    expect(text({ state: "signed", copyByEmail: true })).toContain("We will email you a copy");
  });
  it("does not mention email for a completed envelope without a planned copy", () => {
    expect(text({ state: "completed" })).not.toContain("email");
  });
  it("says who will send the link when the link is shared, and promises email only when it is planned", () => {
    expect(text({ state: "waiting" })).toContain("Priya Nair will send you the link");
    expect(text({ state: "waiting", linkByEmail: true })).toContain("We will email your link");
  });
  it("says whether the sender was told of a decline by the signer", () => {
    expect(text({ state: "declined-by-you", senderToldOfDecline: false })).not.toContain("has been told");
    expect(text({ state: "declined-by-you", senderToldOfDecline: true })).toContain("Priya Nair has been told");
  });
  it("says the signature is recorded to a signer who signed before the envelope ended", () => {
    for (const state of ["declined", "voided", "expired"] as const) {
      expect(finishedText({ ...base, state, signed: true })[0]).toBe("Your signature is recorded");
    }
  });
  it("names the person who sent it only when the name is known", () => {
    expect(text({ state: "signed", senderName: null })).toContain("ask the person who sent it");
  });
  it("gives the dead link text for a state that is not finished", () => {
    expect(finishedText({ ...base, state: "sign" })[0]).toBe("This link is not active");
  });
});

describe("finished page wording on neighbouring components", () => {
  it("DeclineDialog warns before the reason is given", () => {
    const markup = renderToStaticMarkup(createElement(DeclineDialog, { token: "tok", onClose: () => undefined, onSubmitting: () => undefined }));
    expect(markup).toContain("stops the whole envelope for everyone");
    expect(markup).toContain("firm&#x27;s staff");
  });
  it("SignerHeader names the code only when the code is asked for", () => {
    const props = { companyName: "Acme", title: "Share transfer", signerName: "Mei", neutral: true };
    expect(renderToStaticMarkup(createElement(SignerHeader, { ...props, asksCode: false }))).not.toContain("Enter the code");
    expect(renderToStaticMarkup(createElement(SignerHeader, { ...props, asksCode: true }))).toContain("Enter the code");
  });
  it("the download link page says the link does not work and how to get a fresh copy", () => {
    const markup = renderToStaticMarkup(createElement(LinkNotWorkingPage));
    expect(markup).toContain("This download link does not work");
    expect(markup).toContain("ask the person who sent you the document");
  });
});
