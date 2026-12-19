import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SignerSource } from "../_lib/signer-source-types";
import { PinnedCard, type PinnedCardProps } from "./PinnedCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));

const ann: SignerSource = { key: "pinned-c1", name: "ZZ UX TEST Ann", role: "Signer", email: "ann@kopi.example", address: "", contactId: "c1", officerId: null };

describe("PinnedCard", () => {
  const render = (patch: Partial<PinnedCardProps> = {}) =>
    renderToStaticMarkup(
      <PinnedCard
        pinned={[]}
        status="done"
        busyId={null}
        error={null}
        isAdded={() => false}
        onAdd={() => undefined}
        onUnpin={() => undefined}
        onRetry={() => undefined}
        {...patch}
      />,
    );

  it("says it is loading", () => {
    expect(render({ status: "loading" })).toContain("Loading pinned signers…");
  });

  it("says the list could not be loaded", () => {
    expect(render({ status: "failed" })).toContain("The pinned signers could not be loaded.");
    expect(render({ status: "failed" })).toContain(">Try again</button>");
    expect(render()).not.toContain("Try again");
  });

  it("says no one is pinned yet, when the list is empty", () => {
    expect(render()).toContain("No one pinned yet. Use Pin on a contact or a signer.");
  });

  it("has a header with a pin icon, the count and an (i) that says what pinned signers are", () => {
    const html = render({ pinned: [ann] });
    expect(html).toContain("Pinned signers");
    expect(html).toContain('<span class="esg-pin-count">1</span>');
    expect(html).toContain('aria-label="About pinned signers"');
    expect(html).toContain("Signers the firm uses often, pinned for the whole workspace");
    expect(html).not.toContain('class="s"');
  });

  it("shows the count only once the list is loaded", () => {
    expect(render({ status: "loading" })).not.toContain("esg-pin-count");
    expect(render({ status: "failed" })).not.toContain("esg-pin-count");
    expect(render()).toContain('<span class="esg-pin-count">0</span>');
  });

  it("shows a pinned person with name, email, a plus to add and a More menu, and no visible Unpin", () => {
    const html = render({ pinned: [ann] });
    expect(html).toContain("<b>ZZ UX TEST Ann</b>");
    expect(html).toContain("ann@kopi.example");
    expect(html).toContain('aria-label="Add ZZ UX TEST Ann as a signer"');
    expect(html).toContain('aria-label="More for ZZ UX TEST Ann"');
    expect(html).not.toContain(">Unpin<");
  });

  it("shows a check mark, not an add button, for a pinned person already on the envelope", () => {
    const html = render({ pinned: [ann], isAdded: () => true });
    expect(html).toContain('aria-label="ZZ UX TEST Ann is already a signer"');
    expect(html).not.toContain("Add ZZ UX TEST Ann");
    expect(html).not.toContain(">Added<");
  });

  it("shows an error as an alert", () => {
    expect(render({ error: "The pin could not be saved. Try again." })).toContain('role="alert"');
  });
});
