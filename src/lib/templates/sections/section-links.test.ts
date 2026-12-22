import { describe, expect, it } from "vitest";
import { questionKey } from "./question-key";
import { readSectionTicks } from "./read-section-ticks";
import { sectionTicksQuery } from "./section-ticks-query";

describe("ticks in a preview link", () => {
  it("come back as they were sent, and junk is left out", () => {
    const ticks = { a: true, b: false, constructor: true };
    expect(readSectionTicks(new URLSearchParams(sectionTicksQuery(ticks)))).toEqual(ticks);
    expect(sectionTicksQuery({})).toBe("");
    expect(readSectionTicks(new URLSearchParams("?on=__proto__&on=a%20b&off=&other=x&on=ok"))).toEqual({ ok: true });
  });
});

describe("the key of a typed question", () => {
  it("is made of its words, or refused", () => {
    expect(questionKey(" Nominee director? ")).toBe("nominee_director");
    expect(questionKey("AGM (2nd)")).toBe("agm_2nd");
    for (const bad of ["", "??", "2nd director", "董事"]) expect(questionKey(bad)).toBeNull();
  });
});
