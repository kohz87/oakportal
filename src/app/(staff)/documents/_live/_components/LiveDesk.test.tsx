import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { DEFAULT_MARGINS } from "@/lib/templates/template-page-css";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import type { LiveItemFields } from "@/lib/live-doc/live-state-schema";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import type { LiveDeskState } from "../_lib/use-live-desk";
import { LiveDesk } from "./LiveDesk";

vi.mock("next/navigation", () => ({ usePathname: () => "/zz" }));
vi.mock("../actions/load-section-picks-action", () => ({ loadSectionPicksAction: vi.fn() }));
vi.mock("../../generate/actions/search-party-contacts-action", () => ({ searchPartyContactsAction: vi.fn() }));

describe("the questions beside a live document", () => {
  const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
  const side = (content: TiptapNode[], data: Record<string, unknown> = {}, itemFields?: LiveItemFields, isWhole = false) => {
    const example = makeLiveExample({ type: "doc", content }, data);
    const live = itemFields ? { ...example, state: { ...example.state, itemFields } } : example;
    const desk = { editor: null, doc: null, live, popAt: null, picking: null, sections: { rows: liveSectionRows(live), chosen: null, hot: null } } as unknown as LiveDeskState;
    const html = renderToStaticMarkup(
      <ToastProvider>
        <LiveDesk title="ZZ Resolution" desk={desk} made={live} paper={{ pageSize: "A4", margins: DEFAULT_MARGINS }} lists={{}} onAdd={vi.fn()} asks={{ source: null, names: {}, reader: { answer: vi.fn(), person: vi.fn() } }} />
      </ToastProvider>,
    );
    return isWhole ? html : html.slice(html.indexOf('aria-label="People, sections and questions of this document">'));
  };

  it("speaks of sections only when there are sections to switch", () => {
    expect(side([line("At {{venue}}")])).toContain("Change an answer and the document follows.");
    expect(side([{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ", "on"), content: [line("At {{venue}}")] }])).toContain("Only what the sections that are on need.");
  });

  it("has one list of sections in paper order: what always prints says so in place of a switch, and numbers count what prints", () => {
    const html = side([
      { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ First", "on"), use: "required" }, content: [line("ZZ")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Second", "off"), numbered: true }, content: [line("ZZ")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("c", "ZZ Third", "on"), numbered: true }, content: [line("ZZ")] },
    ]);
    expect(html.match(/<h2/g)).toHaveLength(1);
    expect(html).toMatch(/<h2[^>]*>Sections</);
    expect(html.match(/role="switch"/g)).toHaveLength(2);
    expect(html).toMatch(/ZZ First.*Always on.*ZZ Second.*ZZ Third/);
    expect(html).toContain("1.");
    expect(html).not.toContain("2.");
    expect(html).not.toMatch(/Required|Template default|[Uu]ntick|ticked|Also in|Only here/);
  });

  // A switch takes somebody out of all of them.
  it("people whom two sections print have a card above the sections, and the questions stand under them", () => {
    const html = side([
      { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Each", "on"), repeat: "directors" }, content: [line("{{director.name}} at {{venue}}")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Again", "on"), repeat: "directors" }, content: [line("{{director.name}}")] },
    ], { "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": "ZZ Tan" } }] });
    const titles = [...html.matchAll(/<h2[^>]*>([^<]+)</g)].map((match) => match[1]);
    expect(titles).toEqual(["Directors", "Sections", "Questions"]);
  });

  // The approved mock-up.
  it("its page is one card with its name, and the people of a section stand under it with their switches", () => {
    const html = side([
      { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Each", "on"), repeat: "directors" }, content: [line("______________________________"), line("{{director.name}} at {{venue}}")] },
    ], { "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": "ZZ Tan" } }] }, undefined, true);
    const titles = [...html.matchAll(/<h2[^>]*>([^<]+)</g)].map((match) => match[1]);
    expect(titles).toEqual(["ZZ Resolution", "Sections", "Questions"]);
    expect(html).toMatch(/class="live-head"><h2>ZZ Resolution<\/h2>.*1 to fill in.*Next blank.*class="tpl-toolbar"/);
    expect(html).toMatch(/ZZ Each<\/b><span>1 of 1 sign<.*class="secs-below">.*data-person="officer:a".*Add person.*<\/ol>/);
  });

  it("asks what a template asks about each signer of an agreement under their name, orange until it is answered unless it may stay blank", () => {
    const list = "repeat.signers";
    const signer = { key: "officer:a", idKey: null, fromContacts: false, values: { "signer.name": "ZZ Tan", "signer.role": "Director", "item.zz_share": "", "item.zz_note": "", "item.zz_sum": "1,200.00" } };
    const html = side([{ type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ Each", "on"), repeat: "signers" }, content: [line("{{signer.name}} {{item.zz_share}} {{item.zz_note}} {{item.zz_sum}}")] }], { [list]: [signer] }, { "item.zz_share": { label: "Shares held", type: "number" }, "item.zz_note": { label: "Remark", type: "text", optional: true }, "item.zz_sum": { label: "Sum", type: "currency" } });
    const mark = (label: string) => new RegExp('class="field mark-(\\w+)"[^>]*>(?:(?!class="field).)*?' + label).exec(html)?.[1];
    expect([mark("Shares held"), mark("Remark"), mark("Sum")]).toEqual(["open", "quiet", "filled"]);
    expect(html).toMatch(/value="1,?200(\.00)?"/);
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

  it("says once, by the sections, that a heading for resolutions stands there with none under it", () => {
    const html = side([
      { type: "oakSection", attrs: newSectionAttrs("a", "ZZ Resolved that", "on"), content: [line("ZZ")] },
      { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Second", "off"), numbered: true }, content: [line("ZZ")] },
    ]);
    expect(html.match(/Switch on a resolution, or switch off “ZZ Resolved that”\./g)).toHaveLength(1);
  });

  it("asks nothing when there is nothing to ask", () => {
    const html = side([line("ZZ")]);
    expect(html).not.toMatch(/Questions<|Filled in for you/);
  });

  it("folds the record's values away while they are all there, and opens them when one is missing", () => {
    expect(side([line("{{company.name}}")], { company: { name: "ZZ Kopi" } })).toMatch(/<details class="live-details"><summary>.*Filled in for you/);
    expect(side([line("{{company.name}}")])).toMatch(/<details class="live-details" open="">.*1 without a value/);
  });
});
