import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeSectionNode } from "./make-section-node";

const line = (text: string, attrs?: Record<string, unknown>): TiptapNode => ({ type: "paragraph", ...(attrs ? { attrs } : {}), content: [{ type: "text", text }] });
const settings = { rule: null, numbered: false, pageBreakBefore: false, repeat: null } as const;

// The wording of six library sections: ordinary, a numbered resolution, a scope of work, one that holds another, one with a repeat and one that is empty.
export const LIBRARY_PRINT_SECTIONS: { name: string; category: "OTHER" | "RESOLUTION" | "AGREEMENT"; contentJson: TiptapNode }[] = [
  { name: "zz_note", category: "OTHER", contentJson: { type: "doc", content: [line("The company keeps its register at {{company.registeredAddress}}."), { type: "bulletList", content: [{ type: "listItem", content: [line("ZZ first")] }, { type: "listItem", content: [line("ZZ second")] }] }] } },
  { name: "zz_bank", category: "RESOLUTION", contentJson: { type: "doc", content: [line("ZZ OPENING OF BANK ACCOUNT", { textAlign: "justify" }), line("that a bank account be opened for {{company.name}} on {{meeting.date}}.", { textAlign: "justify" })] } },
  { name: "zz_scope", category: "AGREEMENT", contentJson: { type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "ZZ Scope" }] }, { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [line("Monthly accounts")] }, { type: "tableCell", content: [line("{{engagement.fee}}")] }] }] }] } },
  { name: "zz_outer", category: "OTHER", contentJson: { type: "doc", content: [line("ZZ before"), line("{{> zz_note}}"), line("ZZ after")] } },
  { name: "zz_people", category: "OTHER", contentJson: { type: "doc", content: [line("{{#each officers as officer}}"), line("{{officer.name}}, {{officer.role}}"), line("{{/each}}")] } },
  { name: "zz_blank", category: "OTHER", contentJson: { type: "doc", content: [{ type: "paragraph" }] } },
];

// Templates that take those sections in every way a template can: on its own in a section with each kind of setting, between other text, and without any section.
export const LIBRARY_PRINT_TEMPLATES: Record<string, TiptapNode> = {
  linked: {
    type: "doc",
    content: [
      line("ZZ UX TEST {{company.name}}"),
      makeSectionNode("a1", { attrs: { title: "Bank", use: "required", ...settings, numbered: true, numberStop: true }, content: [line("{{> zz_bank}}")] }),
      makeSectionNode("a2", { attrs: { title: "Bank again", use: "on", ...settings, numbered: true, numberStop: true, pageBreakBefore: true }, content: [line("{{> zz_bank}}"), { type: "paragraph" }] }),
      makeSectionNode("a3", { attrs: { title: "Off", use: "off", ...settings, numbered: true }, content: [line("{{> zz_note}}")] }),
      makeSectionNode("a4", { attrs: { title: "Scope", use: "required", ...settings, pageBreakBefore: true }, content: [line("{{> zz_scope}}")] }),
      makeSectionNode("a5", { attrs: { title: "Mixed", use: "on", ...settings, numbered: true }, content: [line("ZZ own words"), line("{{> zz_outer}}"), line("{{> zz_blank}}")] }),
      makeSectionNode("a6", { attrs: { title: "Each director", use: "required", ...settings, repeat: "directors" }, content: [line("{{> zz_people}}")] }),
    ],
  },
  plain: { type: "doc", content: [line("ZZ start"), ...LIBRARY_PRINT_SECTIONS.map((one) => line("{{> " + one.name + "}}")), line("ZZ end")] },
  missing: { type: "doc", content: [makeSectionNode("b1", { attrs: { title: "Gone", use: "required", ...settings }, content: [line("{{> zz_gone}}")] })] },
};

export const LIBRARY_PRINT_DATA = {
  today: "26 Dec 2026",
  company: { name: "ZZ UX TEST Kopi Pte. Ltd.", uen: "201812345K", registeredAddress: "8 Holland Hill" },
  officers: [{ name: "ZZ Mei Tan", role: "Director" }, { name: "ZZ Joyce Lee", role: "Secretary" }],
  "engagement.fee": "S$1,200.00",
};
