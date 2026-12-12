import { describe, expect, it } from "vitest";
import { envelopeLinkView } from "./envelope-link-view";

const signer = { type: "SIGNER", status: "NOTIFIED", linkAvailable: true };
const view = (status: "SENT" | "IN_PROGRESS" | "DRAFT" | "COMPLETED", deliveryMethod: string, transport: string | null = "smtp") =>
  envelopeLinkView({ status, deliveryMethod, recipients: [signer] }, transport);

describe("what the envelope page shows about signing links", () => {
  it("shows the card on every live envelope, email delivery included", () => {
    for (const status of ["SENT", "IN_PROGRESS"] as const) {
      expect(view(status, "EMAIL").showCard).toBe(true);
      expect(view(status, "SHARE_LINK").showCard).toBe(true);
    }
  });

  it("shows no card and no header signer once the envelope is not live", () => {
    for (const status of ["DRAFT", "COMPLETED"] as const) {
      expect(view(status, "SHARE_LINK")).toMatchObject({ showCard: false, headerSigner: null });
    }
  });

  it("names the one waiting signer and words a local-outbox email envelope as hand-over", () => {
    expect(view("SENT", "EMAIL")).toMatchObject({ headerSigner: signer, sendsBy: "EMAIL" });
    expect(view("SENT", "EMAIL", "outbox").sendsBy).toBe("SHARE_LINK");
  });
});
