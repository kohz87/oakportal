import { describe, expect, it } from "vitest";
import { shownDeliveryMethod } from "./shown-delivery-method";

describe("the delivery method the envelope page words", () => {
  it("does not promise an email when mail only goes to the local outbox", () => {
    expect(shownDeliveryMethod("EMAIL", "outbox")).toBe("SHARE_LINK");
  });

  it("keeps the envelope's own method otherwise", () => {
    expect(shownDeliveryMethod("EMAIL", "smtp")).toBe("EMAIL");
    expect(shownDeliveryMethod("EMAIL", "graph")).toBe("EMAIL");
    expect(shownDeliveryMethod("EMAIL", null)).toBe("EMAIL");
    expect(shownDeliveryMethod("SHARE_LINK", "outbox")).toBe("SHARE_LINK");
  });
});
