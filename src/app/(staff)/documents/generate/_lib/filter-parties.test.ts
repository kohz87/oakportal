import { describe, expect, it } from "vitest";
import type { Party } from "@/lib/templates/party/party-types";
import { filterParties } from "./filter-parties";

const TAN: Party = { key: "officer:o1", name: "ZZ UX TEST Tan", roles: [], sources: ["officers"], corporate: false };

describe("filterParties", () => {
  it("finds by name, whatever the case", () => {
    expect(filterParties([TAN], " tan ")).toEqual({ matches: [TAN], message: null });
  });

  it("says when a search matches nobody, and when nobody is recorded", () => {
    expect(filterParties([TAN], "lim")).toEqual({ matches: [], message: "No one matches that search." });
    expect(filterParties([], "").message).toBe("No one is recorded here.");
  });
});
