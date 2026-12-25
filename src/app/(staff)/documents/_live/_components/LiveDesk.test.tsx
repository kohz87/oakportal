import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { DEFAULT_MARGINS } from "@/lib/templates/template-page-css";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import type { LiveDeskState } from "../_lib/use-live-desk";
import { LiveDesk } from "./LiveDesk";

vi.mock("next/navigation", () => ({ usePathname: () => "/zz" }));
vi.mock("../../generate/actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

describe("the questions beside a live document", () => {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const side = (content: TiptapNode[], data: Record<string, unknown> = {}, items: string[] | null = null) => {
    const live = makeLiveExample({ type: "doc", content }, data);
    const desk = { editor: null, doc: null, live, popAt: null, picking: null } as unknown as LiveDeskState;
    const html = renderToStaticMarkup(
      <ToastProvider>
        <LiveDesk desk={desk} made={live} paper={{ pageSize: "A4", margins: DEFAULT_MARGINS }} lists={{}} ownResolutions={items} asks={{ source: null, names: {}, reader: { answer: vi.fn(), person: vi.fn() } }} />
      </ToastProvider>,
    );
    return html.slice(html.indexOf('aria-label="Questions of this document">'));
  };

  it("speaks of sections only when there are sections to switch", () => {
    expect(side([line("At {{venue}}")])).toContain("Change an answer and the document follows.");
    expect(side([{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("At {{venue}}")] }])).toContain("Only what the sections that are on need.");
  });

  it("a section is a switch with nothing under it but what decides it; a required one is on and cannot be changed", () => {
    const html = side([
      { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ First", "on"), use: "required" }, content: [line("ZZ")] },
      { type: "oakSection", attrs: newSectionAttrs("b", "ZZ Second", "on"), content: [line("ZZ")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("c", "ZZ Third", "off"), rule: { field: "nominee", op: "equals", value: "Yes" } }, content: [line("ZZ")] },
    ]);
    expect(html.match(/role="switch"/g)).toHaveLength(3);
    expect(html).toMatch(/<input[^>]*disabled=""[^>]*checked=""[^>]*>.*?ZZ First.*?Required.*?ZZ Second/);
    expect(html.match(/disabled=""/g)).toHaveLength(1);
    expect(html).not.toMatch(/Template default|[Uu]ntick|ticked/);
  });

  it("a question says how it stands in words, beside its mark: to fill in, filled in, or only not answered", () => {
    const html = side([
      line("At {{venue}} on {{day}}."),
      { type: "oakSection", attrs: { ...newSectionAttrs("c", "ZZ Third", "off"), rule: { field: "nominee", op: "equals", value: "Yes" } }, content: [line("ZZ")] },
    ], { day: "1 Jan 2027" });
    const box = (key: string) => new RegExp('data-live-key="' + key + '".*?(?=data-live-key|$)').exec(html)![0];
    expect(box("venue")).toMatch(/class="field mark-open".*class="live-open">No answer yet</);
    expect(box("day")).toMatch(/class="field mark-filled"/);
    expect(box("day")).not.toContain("No answer yet");
    expect(box("nominee")).toMatch(/class="field mark-quiet".*No answer yet/);
    expect(box("nominee")).not.toContain("live-open");
  });

  it("leaves the switch of a resolution to its own card, and keeps that of an optional part of its clause", () => {
    const part = (id: string, title: string, use: "on" | "off", rule: { field: string; op: "truthy" } | null = null): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, title, use), rule }, content: [line("ZZ")] });
    const all = [part("res-item-1", "ZZ Resolution", "on"), part("res-item-1-1", "ZZ Optional", "off"), part("res-x", "ZZ By a rule", "off", { field: "nominee", op: "truthy" })];
    const html = side(all, {}, ["item-1", "x"]);
    expect(html).not.toContain("ZZ Resolution");
    expect(html).toContain("ZZ Optional");
    expect(html).toContain("ZZ By a rule");
    expect(side(all)).toContain("ZZ Resolution");
  });

  // The stylesheet gives the document the full width when this side is empty (:empty), so nothing at all may be drawn.
  it("is truly empty when there is nothing to switch or to ask", () => {
    expect(side([line("ZZ")])).toMatch(/^aria-label="Questions of this document"><\/div>/);
  });

  it("folds the record's values away while they are all there, and opens them when one is missing", () => {
    expect(side([line("{{company.name}}")], { company: { name: "ZZ Kopi" } })).toMatch(/<details class="live-details"><summary>.*Filled in for you/);
    expect(side([line("{{company.name}}")])).toMatch(/<details class="live-details" open="">.*1 without a value/);
  });
});
