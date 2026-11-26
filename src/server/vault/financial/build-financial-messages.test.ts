import { describe, expect, it } from "vitest";
import { buildFinancialMessages } from "./build-financial-messages";

describe("buildFinancialMessages", () => {
  it("sends the system prompt and the document text, with the note when there is one", () => {
    const messages = buildFinancialMessages("[Page 1]\nTax invoice", "Paid by card");
    expect(messages.map((m) => m.role)).toEqual(["system", "user"]);
    expect(messages[1]?.content).toContain("Tax invoice");
    expect(messages[1]?.content).toContain("Staff note (context only):\nPaid by card");
  });

  it("omits the note block when there is no note", () => {
    const messages = buildFinancialMessages("[Page 1]\nReceipt", null);
    expect(messages[1]?.content).not.toContain("Staff note");
  });
});
