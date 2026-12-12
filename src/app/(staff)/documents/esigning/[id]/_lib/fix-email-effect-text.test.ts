import { describe, expect, it } from "vitest";
import { fixEmailEffectText } from "./fix-email-effect-text";

const NAME = "Mei Ling Tan";

describe("what the fix-email dialog says before confirming", () => {
  it("says a queued signer is not up yet, for email and for a copied link", () => {
    const byEmail = fixEmailEffectText(NAME, "EMAIL", false);
    expect(byEmail).toBe("It is not " + NAME + "'s turn yet. Nothing is sent now; they are emailed their link when their turn comes.");
    const manual = fixEmailEffectText(NAME, "SHARE_LINK", false);
    expect(manual).toBe("It is not " + NAME + "'s turn yet. Nothing is sent. Copy their link from the Signers list when their turn comes.");
  });

  it("never speaks of a turn when nobody is ahead of them", () => {
    for (const deliveryMethod of ["EMAIL", "SHARE_LINK"]) {
      expect(fixEmailEffectText(NAME, deliveryMethod, false, false)).toBe("Their link has not been sent yet. Nothing is sent now.");
    }
  });

  it("says a waiting signer is emailed, or that the link must be copied, and that the old link stops", () => {
    const byEmail = fixEmailEffectText(NAME, "EMAIL", true);
    expect(byEmail).toBe("A link will be emailed to " + NAME + " at the address below. If you change the address, the old link stops working.");
    const manual = fixEmailEffectText(NAME, "SHARE_LINK", true);
    expect(manual).toBe("No email is sent: copy " + NAME + "'s link and send it yourself. If you change the address, the old link stops working.");
  });

  it("names the signer in every wording", () => {
    for (const deliveryMethod of ["EMAIL", "SHARE_LINK"]) {
      for (const waiting of [true, false]) {
        expect(fixEmailEffectText(NAME, deliveryMethod, waiting)).toContain(NAME);
      }
    }
  });
});
