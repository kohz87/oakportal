import { describe, expect, it } from "vitest";
import { typedAnswer } from "./typed-answer";

describe("typedAnswer", () => {
  it("reads a text answer and its field id", () => {
    expect(typedAnswer({ name: "field-abc", type: "text", value: "Director" })).toEqual({ id: "abc", value: "Director" });
  });
  it("ignores tick boxes, the signature and the typed signature name", () => {
    expect(typedAnswer({ name: "field-abc", type: "checkbox", value: "on" })).toBeNull();
    expect(typedAnswer({ name: "signature", type: "hidden", value: "data:" })).toBeNull();
    expect(typedAnswer({ name: "", type: "text", value: "Mei" })).toBeNull();
  });
});
