import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { liveQuestions } from "@/lib/live-doc/live-questions";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../../../tests/helpers/make-live-example";
import { LiveQuestions } from "./LiveQuestions";
import { SectionTicks } from "./SectionTicks";

vi.mock("../actions/pick-live-answer-action", () => ({ pickLiveAnswerAction: vi.fn() }));
vi.mock("../../../../generate/actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

describe("the left side of a made document", () => {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const side = (content: TiptapNode[], sectioned: boolean) => {
    const live = makeLiveExample({ type: "doc", content }, {});
    return renderToStaticMarkup(
      <div>
        <SectionTicks sections={[]} state={live.state} onTick={vi.fn()} />
        <LiveQuestions documentId="d" state={live.state} sectioned={sectioned} questions={liveQuestions(live)} source={null} names={{}} onChange={vi.fn()} />
      </div>,
    );
  };

  it("speaks of sections only when there are sections to tick", () => {
    expect(side([line("At {{venue}}")], false)).toContain("Change an answer and the document follows.");
    expect(side([{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("At {{venue}}")] }], true)).toContain("Only what the ticked sections need.");
  });

  // The stylesheet gives the document the full width when this side is empty (:empty), so nothing at all may be drawn.
  it("is truly empty when there is nothing to tick or to ask", () => {
    expect(side([line("ZZ")], false)).toBe("<div></div>");
  });
});
