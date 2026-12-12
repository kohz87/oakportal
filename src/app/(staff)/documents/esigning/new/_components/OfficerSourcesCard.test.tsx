import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { OfficerSourcesCard } from "./OfficerSourcesCard";

// The lookup never answers, so the card stays in its loading state.
vi.mock("../actions/load-signer-sources-action", () => ({
  loadSignerSourcesAction: () => new Promise(() => undefined),
}));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("OfficerSourcesCard", () => {
  it("shows a loading state, not No officers on record, while the people are loading", () => {
    const markup = renderToStaticMarkup(
      <OfficerSourcesCard companyId="c1" companyName="Kopi Tiam Pte Ltd" isAdded={() => false} whyNot={() => null} onAddAll={() => []} onAdd={() => undefined} />,
    );
    expect(markup).toContain("Loading people…");
    expect(markup).not.toContain("No officers on record");
  });

  it("offers Add everyone", () => {
    const markup = renderToStaticMarkup(
      <OfficerSourcesCard companyId="c1" companyName="Kopi Tiam Pte Ltd" isAdded={() => false} whyNot={() => null} onAddAll={() => []} onAdd={() => undefined} />,
    );
    expect(markup).toContain("Add everyone");
  });
});
