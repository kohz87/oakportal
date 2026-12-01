import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FormSummary } from "./FormSummary";

describe("FormSummary", () => {
  it("is one red boxed banner, the same on every form", () => {
    const html = renderToStaticMarkup(<FormSummary state={{ ok: false, error: "3 fields need attention", fieldErrors: { a: ["x"], b: ["x"], c: ["x"] } }} />);
    expect(html).toContain("auth-ok bad");
    expect(html).toContain("3 fields need attention");
    expect(html).toContain("data-form-summary");
  });
  it("stays, in green, once every wrong field is fixed, so the form below does not move", () => {
    const html = renderToStaticMarkup(<FormSummary state={{ ok: false, error: "All fixed. Save again to continue.", fieldErrors: {} }} />);
    expect(html).toContain("All fixed. Save again to continue.");
    expect(html).not.toContain("auth-ok bad");
    expect(html).toContain("data-form-summary");
  });
  it("shows nothing when all is well", () => {
    expect(renderToStaticMarkup(<FormSummary state={{ ok: true }} />)).toBe("");
    expect(renderToStaticMarkup(<FormSummary state={null} />)).toBe("");
  });
});
