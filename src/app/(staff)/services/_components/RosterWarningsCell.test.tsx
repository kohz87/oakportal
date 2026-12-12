import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { computeServiceWarnings } from "@/server/client-services/compute-service-warnings";
import { RosterWarningsCell } from "./RosterWarningsCell";

describe("RosterWarningsCell", () => {
  it("links No owner to the service when the person may assign an owner, even behind another warning", () => {
    const html = renderToStaticMarkup(<RosterWarningsCell warnings={["2 overdue deadlines", "No owner"]} ownerHref="/services?service=s1&assign=owner" />);
    expect(html).toContain("2 overdue deadlines +1");
    expect(html).toContain('href="/services?service=s1&amp;assign=owner"');
    expect(html).toContain("Assign client owner");
  });

  it("keeps the next steps of overdue deadlines out of the pill and whole in the tooltip", () => {
    const warnings = computeServiceWarnings({
      serviceName: "Secretarial", hasBillingRule: true, noOwner: false, overdueDeadlines: 4, bare: true,
      overdueSteps: [{ tally: "to check the financial period", count: 1 }],
    });
    const html = renderToStaticMarkup(<RosterWarningsCell warnings={warnings} />);
    expect(html).toContain(">4 overdue deadlines<");
    expect(html).toContain('title="4 overdue deadlines (1 to check the financial period)"');
  });

  it("shows only the warning without the link when the person may not assign", () => {
    const html = renderToStaticMarkup(<RosterWarningsCell warnings={["No owner"]} />);
    expect(html).toContain("No owner");
    expect(html).not.toContain("Assign client owner");
    expect(html).not.toContain("<a");
  });
});
