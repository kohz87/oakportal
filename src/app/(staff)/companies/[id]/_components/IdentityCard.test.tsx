import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CompanyView } from "./company-view";
import { IdentityCard } from "./IdentityCard";

const view = (incorporationDate: Date) => ({ company: { uen: "209999001Z", name: "Kopi Lane", entityType: "PRIVATE_LIMITED", status: "LIVE", incorporationDate, homeCurrency: "SGD" } }) as unknown as CompanyView;

describe("IdentityCard", () => {
  it("adds a Not yet incorporated pill beside the status for a future incorporation date", () => {
    const html = renderToStaticMarkup(<IdentityCard view={view(new Date("2999-03-15T00:00:00Z"))} />);
    expect(html).toContain("Live");
    expect(html).toContain("Not yet incorporated");
  });
  it("shows no pill for a past incorporation date", () => {
    expect(renderToStaticMarkup(<IdentityCard view={view(new Date("2015-03-15T00:00:00Z"))} />)).not.toContain("Not yet incorporated");
  });
});
