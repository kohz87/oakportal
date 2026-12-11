import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RosterWarningsCell } from "./RosterWarningsCell";

describe("RosterWarningsCell", () => {
  it("links No owner to the service when the person may assign an owner, even behind another warning", () => {
    const html = renderToStaticMarkup(<RosterWarningsCell warnings={["2 overdue deadlines", "No owner"]} ownerHref="/services?service=s1&assign=owner" />);
    expect(html).toContain("2 overdue deadlines +1");
    expect(html).toContain('href="/services?service=s1&amp;assign=owner"');
    expect(html).toContain("Assign client owner");
  });

  it("shows only the warning without the link when the person may not assign", () => {
    const html = renderToStaticMarkup(<RosterWarningsCell warnings={["No owner"]} />);
    expect(html).toContain("No owner");
    expect(html).not.toContain("Assign client owner");
    expect(html).not.toContain("<a");
  });
});
