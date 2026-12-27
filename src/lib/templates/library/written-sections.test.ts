import { expect, it } from "vitest";
import { SECTION_KINDS } from "./section-kinds";
import { writtenSections } from "./written-sections";

const values = { name: "ZZ Loans", category: SECTION_KINDS.resolution.category, wording: "that ZZ lends.", use: "on" as const };

it("is one piece unless a numbered one prints for each person: then its heading stands apart and prints once, also before anything is typed under it", () => {
  expect(writtenSections(values, "zz").map(({ attrs }) => attrs.repeat)).toEqual([null]);
  expect(writtenSections({ ...values, category: SECTION_KINDS.ordinary.category, repeat: "shareholders" }, "zz").map(({ attrs }) => attrs.repeat)).toEqual(["shareholders"]);
  for (const wording of ["that ZZ lends.", " "]) {
    const [head, part] = writtenSections({ ...values, wording, repeat: "directors" }, "zz");
    expect([head!.attrs.repeat, head!.attrs.numbered, head!.content!.length]).toEqual([null, true, 1]);
    expect([part!.attrs.repeat, part!.attrs.partOf, part!.content!.length]).toEqual(["directors", "zz", 1]);
  }
  // Each resolution has a heading of its own.
  expect(writtenSections({ ...values, repeat: "resolutions" }, "zz")).toHaveLength(1);
});
