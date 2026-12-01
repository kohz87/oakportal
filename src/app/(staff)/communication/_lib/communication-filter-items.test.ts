import { describe, expect, it } from "vitest";
import { communicationFilterItems } from "./communication-filter-items";
import { communicationHref } from "./communication-href";

describe("communicationFilterItems", () => {
  it("has no chips without filters", () => {
    expect(communicationFilterItems({}, null)).toEqual([]);
  });
  it("names each filter in plain words, never the raw code", () => {
    const items = communicationFilterItems({ companyId: "c1", channel: "EMAIL_CHANNEL", direction: "OUTBOUND" }, [{ value: "c1", label: "Maple Pte Ltd" }]);
    expect(items.map((item) => item.label)).toEqual(["Maple Pte Ltd", "Channel: Email", "Direction: Outbound"]);
    expect(items[1]!.href).toBe("/communication?company=c1&direction=OUTBOUND");
  });
  it("links to the plain page when every filter is cleared", () => {
    expect(communicationHref({})).toBe("/communication");
  });
  it("writes the channel as plain words in the address", () => {
    expect(communicationHref({ channel: "PORTAL_MESSAGE_CHANNEL" })).toBe("/communication?channel=portal-message");
  });
});
