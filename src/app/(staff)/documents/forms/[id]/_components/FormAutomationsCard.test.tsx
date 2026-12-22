import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FormAutomationsCard, type FormAutomationsCardProps } from "./FormAutomationsCard";

vi.mock("./TurnOnAiReviewButton", () => ({ TurnOnAiReviewButton: () => <button type="button">Turn on AI review</button> }));

const PAUSED: FormAutomationsCardProps["automations"][number] = { id: "a1", name: "ZZ UX TEST review", status: "PAUSED", statusLabel: "Paused", needsAttention: 0, stepTypes: ["AI_REVIEW"] };
const render = (automations: FormAutomationsCardProps["automations"], canTurnOnAiReview = true) =>
  renderToStaticMarkup(<FormAutomationsCard formId="f1" automations={automations} canCreate canTurnOnAiReview={canTurnOnAiReview} />);

describe("FormAutomationsCard AI review", () => {
  it("offers the one-click when there is no AI review automation", () => {
    expect(render([])).toContain("Turn on AI review");
    expect(render([{ ...PAUSED, status: "ENABLED", stepTypes: ["START_TASK"] }])).toContain("Turn on AI review");
  });

  it.each([["PAUSED", "Paused", "AI review is paused."], ["DRAFT", "Draft", "AI review is a draft."]])("links to a %s one instead", (status, label, words) => {
    const html = render([{ ...PAUSED, status, statusLabel: label }]);
    expect(html).not.toContain(">Turn on AI review<");
    expect(html).toContain(words);
    expect(html).toMatch(/href="\/automations\/a1"[^>]*>Open it/);
  });

  it("offers nothing when it is already on, or without the permissions", () => {
    expect(render([{ ...PAUSED, status: "ENABLED", statusLabel: "On" }])).not.toContain("Turn on AI review");
    expect(render([], false)).not.toContain("Turn on AI review");
  });
});
