import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ServiceStatusCounts } from "@/server/client-services/count-services-by-status";
import { ServicesSwitches } from "./ServicesSwitches";

const counts = { active: 87, paused: 1, ended: 1 } as ServiceStatusCounts;

describe("ServicesSwitches", () => {
  it("names the Archived view and leads back to the family's services", () => {
    const html = renderToStaticMarkup(<ServicesSwitches search={{ status: "archived", family: "Payroll" }} counts={counts} />);
    expect(html).toContain("Archived services");
    expect(html).toContain('aria-current="page"');
    // The space keeps screen readers from running "services" into the hidden words.
    expect(html).toContain('<span aria-hidden="true">×</span> <span class="sr-only">Back to active services</span>');
    expect(html).toContain('href="/services?family=Payroll"');
  });

  it("does not name the Archived view when it is not open", () => {
    const html = renderToStaticMarkup(<ServicesSwitches search={{}} counts={counts} />);
    expect(html).not.toContain("Archived services");
  });
});
