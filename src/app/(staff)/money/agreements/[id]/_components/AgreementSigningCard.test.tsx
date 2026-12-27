import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { AgreementEnvelopeView } from "@/server/agreements/load-agreement-envelope";
import type { AgreementDocument } from "@/server/generation/agreement/list-agreement-documents";
import { AgreementSigningCard } from "./AgreementSigningCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/send-for-signing-action", () => ({ sendForSigningAction: vi.fn() }));
vi.mock("./AddJoinedButton", () => ({ AddJoinedButton: () => null }));

const signer = { id: "r1", name: "Mei Ling Tan", status: "NOTIFIED", viewedAt: null, linkAvailable: true };
const render = (deliveryMethod: string, events: AgreementEnvelopeView["events"] = [], repair: AgreementEnvelopeView["repair"] = null) =>
  renderToStaticMarkup(
    <AgreementSigningCard
      view={{ id: "a1", status: "DRAFT" } as AgreementView}
      envelope={{ id: "e1", title: "Engagement letter", status: "SENT", completedAt: null, deliveryMethod, repair, signers: [signer], events }}
      documents={[]}
    />,
  );

// Regression: a letter made in Generate documents lay in a draft envelope, and the card said "Not sent for signing" and made a second letter and envelope.
describe("a letter made in Generate documents", () => {
  const made = (id: string, where: string | null, isLetter = true, lacksSigners = false): AgreementDocument => ({ id, title: "ZZ Letter " + id, status: "DRAFT", madeAt: "2026-12-27T00:00:00Z", isLetter, signed: null, envelope: where === null ? null : { id: "e-" + id, where, lacksSigners } });
  const card = (documents: AgreementDocument[], letterReady = false) =>
    renderToStaticMarkup(<AgreementSigningCard view={{ id: "a1", status: "DRAFT", generatedDocumentId: "own", documentTitle: "ZZ Own letter", documentMadeAt: "2026-12-26T00:00:00Z", letterReady, letterHasText: letterReady } as AgreementView} envelope={null} documents={documents} />);

  it.each(["In a draft envelope", "Out for signing", "Signed"])("says where it stands: %s", (where) => {
    const html = card([made("g1", where), made("g2", null, false)]);
    expect(html).toContain(where);
    expect(html).toContain("e-g1");
    expect(html).not.toContain("Prepare for signing");
  });

  it("has the button where a press was stopped before the envelope had its signers", () => {
    expect(card([made("g1", "In a draft envelope", true, true)])).toContain("Prepare for signing");
  });

  // Counterexample found (review, M7): "ZZ Letter of disengagement" was taken by its name, without a question.
  it("is the one that goes for signing; of several the person chooses, and any other document is only offered, with nothing chosen", () => {
    expect(card([made("g1", null)])).toContain("the letter made in Generate documents");
    expect(card([made("g1", null)])).not.toContain("radio");
    expect(card([made("g2", null, false)], true)).not.toContain("radio");
    // Counterexample found (review, S16): once the own letter was made, one from another template that was out for signing was neither asked about nor shown.
    for (const where of ["In a draft envelope", "Out for signing", "Signed"]) {
      for (const html of [card([made("g2", where, false)], true), card([made("g1", null), made("g2", where, false)]), card([made("g1", "Out for signing"), made("g2", where, false)])]) {
        expect(html.match(/type="radio"/g)!.length).toBeGreaterThan(1);
        expect(html).toContain("Made in Generate documents · 27 Dec 2026 · " + where);
        expect(html).toContain("Prepare for signing");
      }
    }
    const two = card([made("g1", "Signed")], true);
    expect(two.match(/type="radio"/g)).toHaveLength(2);
    expect(two).toContain("Made here · 26 Dec 2026 · Not sent for signing");
    expect(two).toContain("Made in Generate documents · 27 Dec 2026 · Signed");
    const other = card([made("g2", "Out for signing", false)]);
    expect(other).toContain("Use one of these, or make the agreement&#x27;s letter?");
    expect(other).toContain("Made in Generate documents · 27 Dec 2026 · Out for signing");
    expect(other.match(/type="radio"/g)).toHaveLength(2);
    expect(other).not.toContain("checked");
    // Regression (third look, A): only the same-template case said it.
    for (const html of [two, other]) expect(html).toContain("Signing a letter made in Generate documents does not activate the agreement: do that here afterwards.");
  });
});

describe("AgreementSigningCard", () => {
  // Regression (review, S14): the agreement knew an empty envelope, and the page had no button to put that right.
  it("offers to prepare again only where signing would not activate the agreement, or nobody signs yet", () => {
    expect(render("EMAIL", [], "link")).toContain("would not activate the agreement yet");
    expect(render("EMAIL", [], "signers")).toContain("has no signers yet");
    expect(render("EMAIL", [], "signers")).toContain("Prepare for signing");
    expect(render("EMAIL")).not.toContain("Prepare for signing");
  });

  it("says a shared-link signer's link is ready, not that they were notified", () => {
    expect(render("SHARE_LINK")).toContain("link ready");
    expect(render("SHARE_LINK")).not.toContain("notified");
  });

  it("keeps notified for an emailed signer, unless the email never reached them", () => {
    expect(render("EMAIL")).toContain("notified");
    const failed = { action: "EMAIL_FAILED", recipientId: "r1", mail: "invite", notEmailed: true } as AgreementEnvelopeView["events"][number];
    expect(render("EMAIL", [failed])).toContain("link ready");
  });
});
