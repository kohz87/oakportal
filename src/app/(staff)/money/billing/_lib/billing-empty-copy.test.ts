import { describe, expect, it } from "vitest";
import { billingEmptyCopy } from "./billing-empty-copy";

const counts = { open: 14, billed: 9, waived: 1, upcoming: 0, due: 0, overdue: 14, cancelled: 0, all: 24 };
const none = { open: 0, billed: 0, waived: 0, upcoming: 0, due: 0, overdue: 0, cancelled: 0, all: 0 };

describe("billingEmptyCopy", () => {
  it("does not say there is no billing at all on an empty tab when billing exists", () => {
    const copy = billingEmptyCopy("due", counts);
    expect(copy.title).toBe("Nothing due in the next 14 days");
    expect(copy.hint).not.toContain("Billing comes from the fee lines");
  });

  it.each([
    ["upcoming", "Nothing expected later than 14 days from now"],
    ["overdue", "Nothing overdue"],
    ["waived", "No waived lines"],
    ["cancelled", "No cancelled lines"],
    ["billed", "No billed lines"],
    ["open", "No open lines"],
  ] as const)("gives the words for the %s tab", (tab, title) => {
    expect(billingEmptyCopy(tab, counts).title).toBe(title);
  });

  it("says what cancels a line on the empty Cancelled tab", () => {
    expect(billingEmptyCopy("cancelled", counts).hint).toBe("Lines are cancelled, for example, when a service ends or a fee line is removed.");
  });

  it("says there is no billing to show when there is none at all", () => {
    expect(billingEmptyCopy("open", none).title).toBe("No billing to show");
    expect(billingEmptyCopy("due", none).title).toBe("No billing to show");
  });

  it("does not send people to another tab when there is no billing at all", () => {
    expect(billingEmptyCopy("all", none).hint).toBe("Billing lines appear here once a client service has a fee line.");
    expect(billingEmptyCopy("all", none).hint).not.toContain("another tab");
  });
});
