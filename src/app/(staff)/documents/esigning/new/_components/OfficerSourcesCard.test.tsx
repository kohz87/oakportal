import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { OfficerSourcesCard } from "./OfficerSourcesCard";

vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("OfficerSourcesCard", () => {
  const render = (status: "loading" | "done") =>
    renderToStaticMarkup(
      <OfficerSourcesCard companyName="ZZ UX TEST Pte Ltd" people={[]} status={status} isAdded={() => false} onAddAll={() => []} onAdd={() => undefined} />,
    );

  it("shows a loading state, not No officers on record, while the people are loading", () => {
    const markup = render("loading");
    expect(markup).toContain("Loading people…");
    expect(markup).not.toContain("No officers on record");
  });

  it("offers Add everyone, and says when there are no officers", () => {
    const markup = render("done");
    expect(markup).toContain("Add everyone");
    expect(markup).toContain("No officers on record");
  });
});
