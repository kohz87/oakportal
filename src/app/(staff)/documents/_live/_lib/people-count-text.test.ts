import { expect, it } from "vitest";
import { peopleCountText } from "./people-count-text";

const rows = [true, false].map((on, at) => ({ key: "officer:" + at, name: "ZZ", note: "", on, added: false }));

it("says how many of the people are on, and whether they sign", () => {
  expect(peopleCountText({ repeat: "directors", rows, signs: true }, "for each director")).toBe("1 of 2 sign");
  expect(peopleCountText({ repeat: "directors", rows, signs: false }, "")).toBe("1 of 2 named");
  expect(peopleCountText({ repeat: "resolutions", rows, signs: false }, "")).toBe("1 of 2 print");
});

it("keeps what else the line says, and all of it while nobody is listed", () => {
  expect(peopleCountText({ repeat: "directors", rows, signs: true }, "for each director, companies only")).toBe("1 of 2 sign. For each director, companies only");
  expect(peopleCountText({ repeat: "directors", rows: [], signs: true }, "for each director")).toBe("for each director");
});
