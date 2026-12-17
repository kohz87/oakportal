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
    expect(render({ status: "loading" })).toContain("Loading pinned people…");
  });

  it("says the list could not be loaded", () => {
    expect(render({ status: "failed" })).toContain("The pinned people could not be loaded.");
    expect(render({ status: "failed" })).toContain(">Try again</button>");
    expect(render()).not.toContain("Try again");
  });

  it("says no one is pinned yet, when the list is empty", () => {
    expect(render()).toContain("No one pinned yet. Use Pin on a contact or a signer.");
  });

  it("shows a pinned person with name, email, Add and Unpin", () => {
    const html = render({ pinned: [ann] });
    expect(html).toContain("ZZ UX TEST Ann");
    expect(html).toContain("ann@kopi.example");
    expect(html).toContain('aria-label="Add ZZ UX TEST Ann as signer"');
    expect(html).toContain(">Unpin</button>");
  });

  it("shows Added for a pinned person already on the envelope", () => {
    const html = render({ pinned: [ann], isAdded: () => true });
    expect(html).toContain("Added");
    expect(html).not.toContain("as signer");
  });

  it("shows an error as an alert", () => {
    expect(render({ error: "The pin could not be saved. Try again." })).toContain('role="alert"');
  });
});
