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
const render = (deliveryMethod: string, events: AgreementEnvelopeView["events"] = []) =>
  renderToStaticMarkup(
    <AgreementSigningCard
      view={{ id: "a1", status: "DRAFT" } as AgreementView}
      envelope={{ id: "e1", title: "Engagement letter", status: "SENT", completedAt: null, deliveryMethod, signers: [signer], events }}
      documents={[]}
    />,
  );

// Regression: a letter made in Generate documents lay in a draft envelope, and the card said "Not sent for signing" and made a second letter and envelope.
describe("a letter made in Generate documents", () => {
  const made = (id: string, where: string | null, isLetter = true): AgreementDocument => ({ id, title: "ZZ Letter " + id, status: "DRAFT", isLetter, envelope: where === null ? null : { id: "e-" + id, where } });
  const card = (documents: AgreementDocument[], letterReady = false) =>
    renderToStaticMarkup(<AgreementSigningCard view={{ id: "a1", status: "DRAFT", generatedDocumentId: "own", documentTitle: "ZZ Own letter", letterReady, letterHasText: letterReady } as AgreementView} envelope={null} documents={documents} />);

  it.each(["In a draft envelope", "Out for signing", "Signed"])("says where it stands: %s", (where) => {
    const html = card([made("g1", where), made("g2", null, false)]);
    expect(html).toContain(where);
    expect(html).toContain("e-g1");
    expect(html).not.toContain("Prepare for signing");
  });

  it("is the one that goes for signing; of several the person chooses, and another document about the agreement is none", () => {
    expect(card([made("g1", null)])).toContain("the letter made in Generate documents");
    expect(card([made("g1", null)])).not.toContain("radio");
    const html = card([made("g1", "Signed"), made("g2", null, false)], true);
    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html).toContain("Made here · Not sent for signing");
    expect(html).toContain("Made in Generate documents · Signed");
  });
});

describe("AgreementSigningCard", () => {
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
