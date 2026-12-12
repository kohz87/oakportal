import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { AgreementEnvelopeView } from "@/server/agreements/load-agreement-envelope";
import { AgreementSigningCard } from "./AgreementSigningCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("./SendForSigningButton", () => ({ SendForSigningButton: () => null }));

const signer = { id: "r1", name: "Mei Ling Tan", status: "NOTIFIED", viewedAt: null, linkAvailable: true };
const render = (deliveryMethod: string, events: AgreementEnvelopeView["events"] = []) =>
  renderToStaticMarkup(
    <AgreementSigningCard
      view={{ id: "a1", status: "DRAFT" } as AgreementView}
      envelope={{ id: "e1", title: "Engagement letter", status: "SENT", completedAt: null, deliveryMethod, signers: [signer], events }}
    />,
  );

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
