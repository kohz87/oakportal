import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ReviewSection } from "../_lib/build-review-sections";
import { PublicFormReview } from "./PublicFormReview";

const sections: ReviewSection[] = [
  {
    pageKey: null, title: "About you", href: "/f/x", entries: [
      { key: "name", label: "Name", value: "Ann", blank: false },
      { key: "phone", label: "Phone", value: "Not provided", blank: true },
    ],
  },
  { pageKey: "p2", title: "Money", href: "/f/x?page=p2", entries: [] },
];

function html(): string {
  return renderToStaticMarkup(<PublicFormReview title="Check your answers" intro="Almost there." sections={sections} backHref={null} />);
}

describe("PublicFormReview", () => {
  it("renders the title, the intro and one card per section", () => {
    const out = html();
    expect(out).toContain("Check your answers");
    expect(out).toContain("Almost there.");
    expect(out).toContain('aria-label="About you"');
    expect(out).toContain('aria-label="Money"');
  });

  it("gives each section an Edit link with its own accessible name and href", () => {
    const out = html();
    expect(out).toContain('href="/f/x"');
    expect(out).toContain('href="/f/x?page=p2"');
    expect(out).toContain('aria-label="Edit About you"');
    expect(out).toContain('aria-label="Edit Money"');
  });

  it("marks a blank answer", () => {
    expect(html()).toContain('class="pub-muted"');
  });

  it("uses a definition list for the answers", () => {
    const out = html();
    expect(out).toContain("<dl>");
    expect(out).toContain("<dt>Name</dt>");
    expect(out).toContain("<dd>Ann</dd>");
  });

  it("shows the closing note", () => {
    expect(html()).toContain("Check your answers. Use Edit to change anything before you submit.");
  });

  it("a section with no entries still renders", () => {
    expect(html()).toContain('aria-label="Money"');
  });
});
