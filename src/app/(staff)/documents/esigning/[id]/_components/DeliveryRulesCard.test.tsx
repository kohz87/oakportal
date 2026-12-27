import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { DeliveryRulesCard } from "./DeliveryRulesCard";

const base = {
  status: "SENT", deliveryMethod: "EMAIL", signingOrder: "PARALLEL", recipients: [], documents: [{ id: "d1", fileName: "Deed.pdf", pageCount: 2 }],
  fields: [], reminderFrequencyDays: 3, reminderMaxCount: 5, expiryDays: 7, expiresAt: null,
};
const html = (patch: Record<string, unknown> = {}, sendsBy = "EMAIL") =>
  renderToStaticMarkup(<DeliveryRulesCard envelope={{ ...base, ...patch } as unknown as EnvelopeView} sendsBy={sendsBy} filings={[]} sharePointOn={false} />);

describe("DeliveryRulesCard", () => {
  it.each([["PARALLEL", "Everyone at once"], ["SEQUENTIAL", "One by one"], ["MIXED", "In groups"]])("words the %s signing order", (signingOrder, label) => {
    expect(html({ signingOrder })).toContain(label);
  });

  it("holds the expiry setting: days after sending, a fixed date, or none", () => {
    expect(html()).toContain("7 days after sending");
    expect(html({ expiryDays: null, expiresAt: new Date("2026-12-20T15:59:00Z") })).toContain("On 20 Dec 2026");
    expect(html({ expiryDays: null })).toContain("Never expires");
  });

  // Regression (third look, C): "Email" stood there where email is not set up.
  it("says how it goes out, and promises no email where none is set up or none went", () => {
    expect(html()).toContain("Email");
    expect(html({ deliveryMethod: "SHARE_LINK" }, "SHARE_LINK")).toContain("Manual link");
    expect(html({}, "SHARE_LINK")).toContain("Links you send yourself");
    const over = (email: string | null, events: object[] = []) => html({ status: "COMPLETED", completedAt: new Date(), artifacts: [], recipients: [{ id: "r1", type: "SIGNER", status: "SIGNED", email }], events });
    const outbox = { action: "EMAIL_FAILED", recipientId: "r1", mail: "invite", notEmailed: true };
    for (const unsent of [over(null), over("zz@example.test", [outbox])]) {
      expect(unsent).toContain("Links you send yourself");
      expect(unsent).not.toContain("Email");
    }
    expect(over("zz@example.test")).toContain("Email");
  });

  it("holds no documents and no reminder schedule", () => {
    expect(html()).not.toContain("Deed.pdf");
    expect(html()).not.toContain("reminders");
  });
});

describe("DeliveryRulesCard Save to", () => {
  it.each(["PENDING", "FAILED"])("does not say Vault only while a completed envelope's files are %s", (pdfGenerationStatus) => {
    const out = renderToStaticMarkup(
      <DeliveryRulesCard
        envelope={{ ...base, status: "COMPLETED", pdfGenerationStatus, completedAt: new Date(), artifacts: [] } as unknown as EnvelopeView}
        sendsBy="EMAIL"
        filings={[]}
        sharePointOn
      />,
    );
    expect(out).toContain("Vault, and SharePoint once the files are made");
    expect(out).not.toContain("Vault only");
  });
});
