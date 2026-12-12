import { describe, expect, it } from "vitest";
import type { SignerLinkDelivery } from "@/server/esigning/deliver-signer-link";
import { signerLinkOutcomeText } from "./signer-link-outcome-text";

const NAME = "Mei Ling Tan";
const EMAIL = "mei.ling@kopi.example";
type Outcome = SignerLinkDelivery & { changed: boolean };
const base: Outcome = {
  kind: "emailed", recipientId: "r1", name: NAME, email: EMAIL, byEmail: true,
  newLink: false, oldLinkDead: false, oldLinkWorks: false, changed: false,
};
const outcome = (over: Partial<Outcome>) => signerLinkOutcomeText({ ...base, ...over });

describe("the outcome of a signer link delivery", () => {
  it("says a link was emailed, with the address, and offers no copy", () => {
    const text = outcome({ kind: "emailed" });
    expect(text).toEqual({ message: "A link was emailed to " + NAME + " at " + EMAIL + ".", warning: false });
  });

  it("says the email was saved first when the address changed", () => {
    expect(outcome({ kind: "emailed", changed: true }).message.startsWith("Email saved. A link was emailed to")).toBe(true);
  });

  it("says a maybe-sent mail may have been sent, names Sent Items, and offers a copy when the link is new", () => {
    const text = outcome({ kind: "maybe_sent", newLink: true, oldLinkDead: true });
    expect(text.message).toContain("may have been sent");
    expect(text.message).toContain("Sent Items");
    expect(text.message).toContain("The old link no longer works.");
    expect(text.warning).toBe(true);
    expect(text.copy).toEqual({ recipientId: "r1", label: "Copy new link for " + NAME });
    expect(outcome({ kind: "maybe_sent", newLink: false }).copy).toBeUndefined();
  });

  it("says no email was sent and gives the reason for a failed email", () => {
    const text = outcome({ kind: "failed", byEmail: true, reason: "Wait an hour." });
    expect(text.message).toBe("No email was sent. Wait an hour.");
    expect(text.warning).toBe(true);
  });

  it("says the email could not be sent when there is no reason, and that the old link still works when it does", () => {
    expect(outcome({ kind: "failed", byEmail: true }).message).toBe("The email to " + NAME + " could not be sent.");
    const text = outcome({ kind: "failed", byEmail: true, oldLinkWorks: true, reason: "Wait an hour." });
    expect(text.message).toContain("The link they already have still works.");
  });

  it("offers a new link after a failed email when the link changed, and says the old one is dead", () => {
    const text = outcome({ kind: "failed", byEmail: true, newLink: true, oldLinkDead: true, changed: true });
    expect(text.message).toContain("Email saved.");
    expect(text.message).toContain("The old link no longer works.");
    expect(text.copy).toEqual({ recipientId: "r1", label: "Copy new link for " + NAME });
  });

  it("says a link is not ready for a failed delivery without email", () => {
    const text = outcome({ kind: "failed", byEmail: false, newLink: true });
    expect(text.message).toBe("The link for " + NAME + " is not ready.");
    expect(text.copy?.label).toBe("Copy link for " + NAME);
    expect(outcome({ kind: "failed", byEmail: false, reason: "Try again later." }).message).toBe("The link for " + NAME + " is not ready. Try again later.");
  });

  it("says nothing was emailed when email is not set up here, and offers the copy", () => {
    const text = outcome({ kind: "share", mailOff: true, oldLinkDead: true, newLink: true });
    expect(text.message).toContain("Nothing was emailed: email is not set up here.");
    expect(text.message).toContain("Copy the link and send it to " + NAME + " yourself.");
    expect(text.warning).toBe(true);
    expect(text.copy?.label).toBe("Copy new link for " + NAME);
  });

  it("says no email is sent for a share-link signer, and warns only when the old link died", () => {
    const quiet = outcome({ kind: "share", byEmail: false, oldLinkDead: false });
    expect(quiet.message).toBe("No email is sent for " + NAME + ". Copy the link and send it yourself.");
    expect(quiet.warning).toBe(false);
    expect(quiet.copy?.label).toBe("Copy link for " + NAME);
    const dead = outcome({ kind: "share", byEmail: false, oldLinkDead: true, newLink: true, changed: true });
    expect(dead.warning).toBe(true);
    expect(dead.copy?.label).toBe("Copy new link for " + NAME);
    expect(dead.message).not.toContain("sent again");
  });

  it("says it is not the signer's turn and nothing was sent, with no copy", () => {
    const byEmail = outcome({ kind: "not_waiting", byEmail: true });
    expect(byEmail.message).toBe("It is not " + NAME + "'s turn to sign yet, so nothing was sent. They are emailed their link when their turn comes.");
    expect(byEmail.warning).toBe(false);
    expect(byEmail.copy).toBeUndefined();
    const manual = outcome({ kind: "not_waiting", byEmail: false });
    expect(manual.message).toContain("Copy their link from the Signers list when their turn comes.");
  });

  it("never speaks of a turn when nobody is ahead of them", () => {
    const text = outcome({ kind: "not_waiting", byEmail: true, nobodyAhead: true, changed: true });
    expect(text.message).toBe("Email saved. Their link has not been sent yet, so nothing was sent.");
    expect(text.copy).toBeUndefined();
  });

  it("does not promise a queued signer an email when mail stays on this computer", () => {
    const text = outcome({ kind: "not_waiting", byEmail: true, mailOff: true });
    expect(text.message).toContain("Copy their link from the Signers list when their turn comes.");
    expect(text.message).not.toContain("emailed");
  });

  it("uses the words 'was emailed to' only for a mail that went out", () => {
    const kinds: SignerLinkDelivery["kind"][] = ["maybe_sent", "failed", "share", "not_waiting"];
    for (const kind of kinds) {
      for (const byEmail of [true, false]) {
        for (const mailOff of [true, false]) {
          expect(outcome({ kind, byEmail, mailOff, reason: "x" }).message).not.toContain("was emailed to");
        }
      }
    }
  });
});
