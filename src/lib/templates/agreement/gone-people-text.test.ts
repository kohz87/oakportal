import { expect, it } from "vitest";
import { gonePeopleText } from "./gone-people-text";

it("says who is gone and from where, each name once, and nothing when nobody is", () => {
  expect(gonePeopleText([])).toBe("");
  expect(gonePeopleText([{ id: "contact:a", name: "ZZ Tan" }])).toBe("ZZ Tan is not in the contacts any more.");
  expect(gonePeopleText([{ id: "o1", name: "ZZ Lim" }, { id: "contact:a", name: "ZZ Tan" }, { id: "o2", name: "ZZ Lim" }, { id: "o3", name: "ZZ Ong" }])).toBe("ZZ Tan is not in the contacts any more. ZZ Lim and ZZ Ong are not in office any more.");
});
