import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RevealReasonForm } from "./RevealReasonForm";

describe("RevealReasonForm", () => {
  const html = renderToStaticMarkup(<RevealReasonForm onSubmit={() => {}} onCancel={() => {}} pending={false} error={null} />);

  it("asks for a reason with a labelled box and three quick picks", () => {
    expect(html).toMatch(/<label for="([^"]+)">Why do you need the full ID number\?<\/label>/);
    expect(html).toContain("Filing with ACRA");
    expect(html).toContain("Checking identity (KYC)");
    expect(html).toContain("Correcting a record");
  });

  it("keeps Reveal disabled until the reason is valid", () => {
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>[^]*?Reveal<\/button>/);
  });

  it("shows a server error under the field", () => {
    const withError = renderToStaticMarkup(<RevealReasonForm onSubmit={() => {}} onCancel={() => {}} pending={false} error="You cannot reveal this." />);
    expect(withError).toContain('role="alert"');
    expect(withError).toContain("You cannot reveal this.");
  });
});
