import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { conversionReportSchema, type WordComparison } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { ConversionReport } from "./ConversionReport";
import { WordsCard } from "./WordsCard";

const words: WordComparison = { ran: true, problem: null, cases: 40, untested: 0, same: true, differences: [] };

describe("the report of a conversion", () => {
  it("names fields as people read them, each once", () => {
    const field = (key: string) => ({ tag: key, key, list: null, count: 1 });
    const html = renderToStaticMarkup(<ConversionReport report={{ fields: [field("custom.agm_date"), field("company.name"), field("company.name")], sections: 0, notes: [], words }} />);
    expect(html).toContain("Company name");
    expect(html).not.toMatch(/custom\.|company\.name|agm_date/);
  });

  it("does not call the words the same while conditions are untested, and says that Word's own numbers are not compared", () => {
    const say = (one: Partial<WordComparison>) => renderToStaticMarkup(<WordsCard words={{ ...words, ...one }} />);
    expect(say({})).toContain("Both print the same words");
    expect(say({})).toContain("the numbers Word writes by itself are not compared");
    expect(say({ untested: 3 })).toContain("3 conditions were not tested");
    expect(say({ untested: 3 })).not.toContain("Both print the same words");
    expect(say({ untested: 1, same: false })).toContain("1 condition was not tested");
  });

  it("reads a report stored before untested conditions were counted", () => {
    const { ran, problem, cases, same, differences } = words;
    const old = { ran, problem, cases, same, differences };
    expect(conversionReportSchema.parse({ fields: [], sections: 0, notes: [], words: old }).words.untested).toBe(0);
  });
});
