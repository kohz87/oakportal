// An imported FAQ block: questions and answers render from the reader's trusted strings, native details need no script,
// and the search tools are not in the server markup.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FaqBlock } from "@/server/forms/public/read-faq-block";
import { PublicFormFaqBlock } from "./PublicFormFaqBlock";

const faq = (open: FaqBlock["open"], extra: Partial<FaqBlock> = {}): FaqBlock => ({
  title: "Commonly asked questions",
  open,
  search: true,
  toggle: false,
  mainOpen: false,
  items: [
    { header: "When is the meeting?", bodyHtml: "<p>Within six months.</p>", searchText: "when is the meeting? within six months." },
    { header: "Where is it held?", bodyHtml: "<p>Online.</p>", searchText: "where is it held? online." },
  ],
  ...extra,
});

describe("PublicFormFaqBlock", () => {
  it("shows the question and its answer in native details", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none")} />);
    expect(out).toContain("When is the meeting?");
    expect(out).toContain("Within six months.");
    expect(out).toContain("<details");
  });

  it("opens only the first item for first, and records each item's default for the tools", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("first")} />);
    expect(out.match(/open=""/g)).toHaveLength(1);
    expect(out).toContain('data-open-default="true"');
    expect(out).toContain('data-open-default="false"');
  });

  it("carries the search text of each item", () => {
    expect(renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none")} />)).toContain('data-faq-text="where is it held? online."');
  });

  it("draws no search box or buttons on the server, so a page without script has no dead controls", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none")} />);
    expect(out).not.toContain("Search these questions");
    expect(out).not.toContain("Expand all");
  });

  it("folds the whole block when the main toggle is on, open only when stored open", () => {
    const closed = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none", { toggle: true })} />);
    expect(closed).toMatch(/^<details class="pub-faq">/);
    const open = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none", { toggle: true, mainOpen: true })} />);
    expect(open).toMatch(/^<details class="pub-faq" open="">/);
    expect(renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none")} />)).toMatch(/^<div class="pub-faq">/);
  });

  it("draws the title as a span, so a paragraph or heading in a stored title stays valid inside the summary", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none", { toggle: true, title: "<p>Commonly Asked Questions</p>" })} />);
    expect(out).toMatch(/<summary class="pub-faq-head"><span class="field pub-label">/);
    expect(out).not.toMatch(/<summary[^>]*><div/);
  });
});
