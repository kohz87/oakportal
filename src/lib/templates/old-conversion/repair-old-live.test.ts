import { describe, expect, it } from "vitest";
import { findLiveChangeProblem } from "@/lib/live-doc/find-live-change-problem";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { repairOldLive } from "./repair-old-live";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content });
const DATED = "this {{resolution.date}} day of {{resolution.date}}, {{resolution.date}}";

describe("repairOldLive", () => {
  it("puts right the sections a draft keeps out of its text too, once, and says nothing was changed by hand", () => {
    const old = makeLiveExample(
      { type: "doc", content: [section("open", {}, line("ZZ")), section("off", { use: "off" }, line(DATED)), section("sign", { repeat: "directors" }, line("{{director.name}}, " + DATED))] },
      { resolution: { date: "23 Dec 2026" } },
    );
    const now = repairOldLive(old);
    expect(JSON.stringify(now).match(/"date":"(d|MMMM|yyyy)"/g)).toHaveLength(6);
    expect(repairOldLive(now)).toBe(now);
    expect(findLiveChangeProblem(now, now)).toBeNull();
    const on = toggleSection(now, "off", true, "person");
    expect(repairOldLive(on)).toBe(on);
  });

  it("gives a draft without a mistake back as it is", () => {
    const right = makeLiveExample({ type: "doc", content: [section("open", {}, line("Dated {{resolution.date}}"))] }, { resolution: { date: "23 Dec 2026" } });
    expect(repairOldLive(right)).toBe(right);
  });
});
