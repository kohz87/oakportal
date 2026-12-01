import { describe, expect, it } from "vitest";
import type { OccurrenceDto } from "@/server/billing/billing-types";
import { billingTotalsText } from "./billing-totals-text";

const row = (amountCents: number, currency: string, status: OccurrenceDto["status"] = "OPEN") => ({ amountCents, currency, status }) as OccurrenceDto;

describe("billingTotalsText", () => {
  it("adds the amounts of one currency", () => {
    expect(billingTotalsText([row(120000, "SGD"), row(5050, "SGD", "BILLED")])).toBe("S$1,250.50");
  });
  it("gives one figure per currency", () => {
    expect(billingTotalsText([row(100, "SGD"), row(30000, "USD")])).toBe("S$1.00 · USD 300.00");
  });
  it("leaves out waived and cancelled rows", () => {
    expect(billingTotalsText([row(100, "SGD"), row(900, "SGD", "WAIVED"), row(700, "SGD", "CANCELLED")])).toBe("S$1.00");
    expect(billingTotalsText([row(900, "SGD", "WAIVED")])).toBe("—");
    expect(billingTotalsText([])).toBe("—");
  });
});
