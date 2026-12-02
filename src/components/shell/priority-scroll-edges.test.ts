import { describe, expect, it } from "vitest";
import { priorityScrollEdges } from "./priority-scroll-edges";

describe("priorityScrollEdges", () => {
  it("shows no cue while every tab fits", () => {
    expect(priorityScrollEdges(0, 300, 300)).toEqual({ left: false, right: false });
  });
  it("shows only the right cue at the start", () => {
    expect(priorityScrollEdges(0, 272, 908)).toEqual({ left: false, right: true });
  });
  it("shows both cues in the middle", () => {
    expect(priorityScrollEdges(200, 272, 908)).toEqual({ left: true, right: true });
  });
  it("shows only the left cue at the end", () => {
    expect(priorityScrollEdges(636, 272, 908)).toEqual({ left: true, right: false });
    expect(priorityScrollEdges(630, 272, 908)).toEqual({ left: true, right: false });
  });
});
