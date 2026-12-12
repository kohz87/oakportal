import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EnvelopeView } from "../_lib/envelope-types";
import { DeliveryRulesCard } from "./DeliveryRulesCard";

const base = { status: "DRAFT", deliveryMethod: "EMAIL", recipients: [], documents: [], fields: [], reminderFrequencyDays: 3, reminderMaxCount: 5, expiryDays: 7, expiresAt: null };
const html = (patch: Record<string, unknown>) =>
  renderToStaticMarkup(<DeliveryRulesCard envelope={{ ...base, ...patch } as unknown as EnvelopeView} filings={[]} sharePointOn={false} />);

describe("DeliveryRulesCard reminders", () => {
  it("names the reminder before expiry when it is on and an expiry is set", () => {
    expect(html({ expiryWarningDays: 2 })).toContain("Every 3 days, up to 5, and once 2 days before expiry");
  });
  it("leaves it out when off, with no expiry, or for links shared by staff", () => {
    expect(html({ expiryWarningDays: 2, deliveryMethod: "SHARE_LINK" })).not.toContain("before expiry");
    expect(html({ expiryWarningDays: null })).not.toContain("before expiry");
    expect(html({ expiryWarningDays: 2, expiryDays: null })).not.toContain("before expiry");
  });
});

describe("DeliveryRulesCard Save to", () => {
  it.each(["PENDING", "FAILED"])("does not say Vault only while a completed envelope's files are %s", (pdfGenerationStatus) => {
    const out = renderToStaticMarkup(
      <DeliveryRulesCard
        envelope={{ ...base, status: "COMPLETED", pdfGenerationStatus, completedAt: new Date(), artifacts: [] } as unknown as EnvelopeView}
        filings={[]}
        sharePointOn
      />,
    );
    expect(out).toContain("Vault, and SharePoint once the files are made");
    expect(out).not.toContain("Vault only");
  });
});

describe("DeliveryRulesCard reminder wording", () => {
  it("labels them automatic, and says exactly why none are sent", () => {
    expect(html({})).toContain("Automatic reminders");
    expect(html({ reminderFrequencyDays: null })).toContain("Off: none are sent automatically");
    expect(html({ deliveryMethod: "SHARE_LINK" })).toContain("None: links you share get no reminder emails");
  });
});
