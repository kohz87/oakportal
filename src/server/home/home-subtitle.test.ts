import { describe, expect, it } from "vitest";
import { homeSubtitle } from "./home-subtitle";

describe("homeSubtitle", () => {
  it("counts what needs a fix and points at the top item", () => {
    expect(homeSubtitle({ needFix: 1, startHere: true, weekCount: 0 })).toBe("1 thing needs a fix. Start with the one at the top.");
    expect(homeSubtitle({ needFix: 4, startHere: false, weekCount: 0 })).toBe("4 things need a fix. ");
  });

  it("names only the kinds of trouble that are there", () => {
    expect(homeSubtitle({ needFix: 2, startHere: false, weekCount: 0, categories: ["overdue work"] })).toBe("2 things need a fix (overdue work). ");
    expect(homeSubtitle({ needFix: 5, startHere: true, weekCount: 0, categories: ["overdue work", "billing gaps", "failed files"] })).toBe(
      "5 things need a fix (overdue work, billing gaps and failed files). Start with the one at the top.",
    );
  });

  it("points at the top item when nothing else is late", () => {
    expect(homeSubtitle({ needFix: 0, startHere: true, weekCount: 2 })).toBe("Start with the one at the top.");
  });

  it("reports the week when nothing is urgent", () => {
    expect(homeSubtitle({ needFix: 0, startHere: false, weekCount: 1 })).toBe("1 thing is due this week.");
    expect(homeSubtitle({ needFix: 0, startHere: false, weekCount: 3 })).toBe("3 things are due this week.");
  });

  it("says nothing is waiting when there is nothing to do", () => {
    expect(homeSubtitle({ needFix: 0, startHere: false, weekCount: 0 })).toBe("Nothing is waiting on you right now.");
  });
});
