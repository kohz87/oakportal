import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ListStatusPill } from "./ListStatusPill";

describe("ListStatusPill", () => {
  it("reads Sent and In progress as the same amber In progress pill", () => {
    for (const status of ["SENT", "IN_PROGRESS"]) {
      const html = renderToStaticMarkup(<ListStatusPill status={status} />);
      expect(html).toContain("t-amber");
      expect(html).toContain("In progress");
      expect(html).not.toContain("Sent");
    }
  });

  it("keeps the shared tone for a completed envelope", () => {
    expect(
      renderToStaticMarkup(<ListStatusPill status="COMPLETED" />),
    ).toContain("t-green");
  });
});
