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
