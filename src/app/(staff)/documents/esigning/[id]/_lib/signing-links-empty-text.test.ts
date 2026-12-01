import { describe, expect, it } from "vitest";
import type { EnvelopeRecipientView } from "./envelope-types";
import { signingLinksEmptyText } from "./signing-links-empty-text";

const signer = (status: string, type = "SIGNER") => ({ type, status }) as unknown as EnvelopeRecipientView;

describe("signingLinksEmptyText", () => {
  it("does not say no links are open while a signer has been sent a link", () => {
    expect(signingLinksEmptyText([signer("NOTIFIED")]).title).toBe("No link to copy");
    expect(signingLinksEmptyText([signer("VIEWED")]).description).toContain("This signer was sent their link");
    const two = signingLinksEmptyText([signer("NOTIFIED"), signer("VIEWED")]);
    expect(two.title).toBe("No links to copy");
    expect(two.description).toContain("These signers were sent their links");
  });

  it("says no links are open when nobody has been sent one or all are done", () => {
    expect(signingLinksEmptyText([signer("QUEUED")]).title).toBe("No links are open");
    expect(signingLinksEmptyText([signer("SIGNED"), signer("NOTIFIED", "CC")]).title).toBe("No links are open");
  });
});
