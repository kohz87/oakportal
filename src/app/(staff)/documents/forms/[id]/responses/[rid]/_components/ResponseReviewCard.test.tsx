import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/set-response-review-action", () => ({ setResponseReviewAction: vi.fn() }));
vi.mock("../../../_components/ResponseTagsDialog", () => ({ ResponseTagsDialog: () => null }));

import { ResponseReviewCard } from "./ResponseReviewCard";

describe("ResponseReviewCard", () => {
  // A ghost button has no edge, so its words sat indented under the tags.
  it("draws Edit tags as a button with an edge, which lines up with the tags", () => {
    const html = renderToStaticMarkup(<ResponseReviewCard formId="f1" submissionId="s1" status="new" setByText={null} tags={["ZZ UX TEST"]} canUpdate />);
    const button = /<button[^>]*>Edit tags<\/button>/.exec(html)![0];
    expect(button).toContain('class="btn sm"');
  });
});
