import { describe, expect, it } from "vitest";
import { answersWithUnvisitedDefaults } from "./answers-with-unvisited-defaults";

const defaults = { size: "Small", plan: "Basic" };

describe("answersWithUnvisitedDefaults", () => {
  it("offers a default on a page not shown yet", () => {
    expect(answersWithUnvisitedDefaults({ name: "Ann" }, defaults, ["name"])).toEqual({ name: "Ann", size: "Small", plan: "Basic" });
  });
  it("does not put back a default the person cleared on a page already shown", () => {
    expect(answersWithUnvisitedDefaults({ name: "Ann" }, defaults, ["name", "size"])).toEqual({ name: "Ann", plan: "Basic" });
  });
  it("keeps the person's own answer over a default", () => {
    expect(answersWithUnvisitedDefaults({ size: "Large" }, defaults, [])).toMatchObject({ size: "Large" });
  });
  it("gives a draft that was not made page by page no defaults, as before", () => {
    expect(answersWithUnvisitedDefaults({ name: "Ann" }, defaults, null)).toEqual({ name: "Ann" });
  });
});
