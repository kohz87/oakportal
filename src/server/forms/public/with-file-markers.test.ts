import { describe, expect, it } from "vitest";
import { withFileMarkers } from "./with-file-markers";

describe("withFileMarkers", () => {
  it("marks each question that has a file and keeps the other answers", () => {
    expect(withFileMarkers({ a: "x" }, ["doc"])).toEqual({ a: "x", doc: ["kept"] });
  });
  it("does not change its input", () => {
    const answers = { a: "x" };
    withFileMarkers(answers, ["doc"]);
    expect(answers).toEqual({ a: "x" });
  });
});
