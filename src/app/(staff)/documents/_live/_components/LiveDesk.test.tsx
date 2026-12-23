import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import type { LiveDeskState } from "../_lib/use-live-desk";
import { LiveDesk } from "./LiveDesk";

vi.mock("next/navigation", () => ({ usePathname: () => "/zz" }));
vi.mock("../../generate/actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

describe("the questions beside a live document", () => {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const side = (content: TiptapNode[], data: Record<string, unknown> = {}) => {
    const live = makeLiveExample({ type: "doc", content }, data);
    const desk = { editor: null, doc: null, live, popAt: null, picking: null } as unknown as LiveDeskState;
    const html = renderToStaticMarkup(
      <ToastProvider>
        <LiveDesk desk={desk} made={live} lists={{}} asks={{ source: null, names: {}, reader: { answer: vi.fn(), person: vi.fn() } }} />
      </ToastProvider>,
    );
    return html.slice(html.indexOf('aria-label="Questions of this document">'));
  };

  it("speaks of sections only when there are sections to tick", () => {
    expect(side([line("At {{venue}}")])).toContain("Change an answer and the document follows.");
    expect(side([{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("At {{venue}}")] }])).toContain("Only what the ticked sections need.");
  });

  // The stylesheet gives the document the full width when this side is empty (:empty), so nothing at all may be drawn.
  it("is truly empty when there is nothing to tick or to ask", () => {
    expect(side([line("ZZ")])).toMatch(/^aria-label="Questions of this document"><\/div>/);
  });

  it("folds the record's values away while they are all there, and opens them when one is missing", () => {
    expect(side([line("{{company.name}}")], { company: { name: "ZZ Kopi" } })).toMatch(/<details class="live-details"><summary>.*Filled in for you/);
    expect(side([line("{{company.name}}")])).toMatch(/<details class="live-details" open="">.*1 without a value/);
  });
});
