import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactKycCard } from "./ContactKycCard";

describe("ContactKycCard", () => {
  it("says no forms are linked and how one gets linked", () => {
    const html = renderToStaticMarkup(<ContactKycCard forms={[]} />);
    expect(html).toContain('<div class="empty">No forms linked yet. A form appears here after a pipeline stage sends it to this contact.</div>');
    expect(html).not.toContain('class="list"');
  });

  it("lists a linked form", () => {
    const html = renderToStaticMarkup(<ContactKycCard forms={[{ id: "f1", title: "Made up KYC form", linkedAt: new Date("2026-12-01T02:00:00Z"), submittedAt: null }]} />);
    expect(html).toContain('class="list"');
    expect(html).toContain("Made up KYC form");
    expect(html).toContain("Waiting");
    expect(html).not.toContain("No forms linked");
  });
});
