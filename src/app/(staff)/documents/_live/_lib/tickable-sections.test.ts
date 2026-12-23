import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { tickableSections } from "./tickable-sections";

describe("the sections a document lists with a switch", () => {
  const [head, plain, fees] = [newSectionAttrs("a", "ZZ Head", "required"), newSectionAttrs("b", "", "required"), newSectionAttrs("c", "ZZ Fees", "off")];

  it("lists none when every one is required, so the text has the whole width; else all but the unnamed text", () => {
    expect(tickableSections([head, plain])).toEqual([]);
    expect(tickableSections([])).toEqual([]);
    expect(tickableSections([head, plain, fees])).toEqual([head, fees]);
  });
});
