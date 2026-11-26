import { describe, expect, it } from "vitest";
import { describeSharedPerson } from "./describe-shared-person";
import { joinWithAnd } from "./join-with-and";

describe("describeSharedPerson", () => {
  it("groups companies that share a relationship", () => {
    expect(
      describeSharedPerson([
        { name: "Harbourline Logistics", relationships: ["Director"] },
        { name: "Kestrel Marine", relationships: ["Director"] },
      ]),
    ).toBe("Director of Harbourline Logistics and Kestrel Marine");
  });

  it("lists each relationship, with the later ones in lower case", () => {
    expect(
      describeSharedPerson([
        { name: "Fernhill Education", relationships: ["Shareholder"] },
        { name: "Lumen Orchard", relationships: ["Director"] },
      ]),
    ).toBe("Shareholder of Fernhill Education, director of Lumen Orchard");
  });

  it("uses one phrase for a company with two relationships", () => {
    expect(
      describeSharedPerson([{ name: "Kopi Lane Holdings", relationships: ["Director", "Shareholder"] }, { name: "Saffron Sage", relationships: ["Director"] }]),
    ).toBe("Director of Kopi Lane Holdings and Saffron Sage, shareholder of Kopi Lane Holdings");
  });

  it("returns an empty string when there are no companies", () => {
    expect(describeSharedPerson([])).toBe("");
  });
});

describe("joinWithAnd", () => {
  it("joins one, two and three names", () => {
    expect(joinWithAnd(["A"])).toBe("A");
    expect(joinWithAnd(["A", "B"])).toBe("A and B");
    expect(joinWithAnd(["A", "B", "C"])).toBe("A, B and C");
    expect(joinWithAnd([])).toBe("");
  });
});
