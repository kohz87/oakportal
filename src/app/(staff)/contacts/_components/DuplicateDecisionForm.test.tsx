import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DuplicateDecisionForm } from "./DuplicateDecisionForm";

vi.mock("../actions/record-duplicate-decision-action", () => ({ recordDuplicateDecisionAction: vi.fn() }));

describe("DuplicateDecisionForm", () => {
  it("rules a pair out as Not a duplicate", () => {
    const html = renderToStaticMarkup(<DuplicateDecisionForm contactId="c1" candidateId="c2" />);
    expect(html).toContain(">Not a duplicate</button>");
    expect(html).not.toContain("Not the same person");
  });
});
