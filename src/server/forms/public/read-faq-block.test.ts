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
      search: true,
      toggle: false,
      mainOpen: true,
      items: [
        { header: "When is the meeting?", bodyHtml: "<p>Within six months.</p>", searchText: "when is the meeting? within six months." },
        { header: "Where is it held?", bodyHtml: "<p>Online.</p>", searchText: "where is it held? online." },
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
      { header: "Who may attend?", bodyHtml: "", searchText: "who may attend?" },
    ]);
  });

  it("is null for a paragraph that is not a FAQ", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: null, label: "Notes", options })).toBeNull();
  });

  it("is null for a FAQ with no questions", () => {
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options: [] })).toBeNull();
  });

  it("searches by default and turns search off only when stored as false", () => {
    const read = (validation?: unknown) => readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options, validation })?.search;
    expect(read()).toBe(true);
    expect(read({ faqSearchEnabled: true })).toBe(true);
    expect(read({ faqSearchEnabled: false })).toBe(false);
  });

  it("reads the main toggle and whether it starts open", () => {
    const block = readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options, validation: { faqMainToggleEnabled: true, faqMainDefaultExpanded: false } });
    expect(block).toMatchObject({ toggle: true, mainOpen: false });
    expect(readFaqBlock({ type: "PARAGRAPH", inputType: "info_faq", label: "Q", options })).toMatchObject({ toggle: false });
  });

  it("sanitises headers and answers", () => {
    const block = readFaqBlock({
      type: "PARAGRAPH",
      inputType: "info_faq",
      label: "Q",
      options: [{ label: "<b>Hi</b><script>x()</script>", value: "a", bodyHtml: '<p onclick="x()">Ok</p><script>alert(1)</script>' }],
    });
    expect(block?.items[0]?.header).toBe("<b>Hi</b>");
    expect(block?.items[0]?.bodyHtml).toBe("<p>Ok</p>");
  });
});
