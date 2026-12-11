// An imported FAQ paragraph becomes a collapsible block; anything else is not a FAQ.
import { describe, expect, it } from "vitest";
import { readFaqBlock } from "@/server/forms/public/read-faq-block";

const options = [
  { label: "When is the meeting?", value: "q1", bodyHtml: "<p>Within six months.</p>" },
  { label: "Where is it held?", value: "q2", bodyHtml: "<p>Online.</p>" },
];

describe("readFaqBlock", () => {
  it("reads the questions as items, with the label as the title", () => {
    expect(
      readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Commonly asked", options, validation: { faqDefaultState: "expanded" } }),
    ).toEqual({
      title: "Commonly asked",
      open: "all",
      items: [
        { header: "When is the meeting?", bodyHtml: "<p>Within six months.</p>" },
        { header: "Where is it held?", bodyHtml: "<p>Online.</p>" },
      ],
    });
  });

  it("uses a default title when the label is blank", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "   ", options })?.title).toBe("Commonly asked questions");
  });

  it("opens the first item only for first_expanded, and none for anything else", () => {
    expect(
      readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options, validation: { faqDefaultState: "first_expanded" } })?.open,
    ).toBe("first");
    expect(
      readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options, validation: { faqDefaultState: "collapsed" } })?.open,
    ).toBe("none");
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options })?.open).toBe("none");
  });

  it("keeps a question that has no answer text", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options: [{ label: "Who may attend?", value: "q3" }] })?.items).toEqual([
      { header: "Who may attend?", bodyHtml: "" },
    ]);
  });

  it("is null for a paragraph that is not a FAQ", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: null, label: "Notes", options })).toBeNull();
  });

  it("is null for a FAQ with no questions", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options: [] })).toBeNull();
  });
});
