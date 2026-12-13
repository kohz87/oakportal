import { describe, expect, it } from "vitest";
import { answersToSaved } from "./answers-to-saved";

describe("answersToSaved", () => {
  it("writes field answers under field-<id> and leaves out empty pictures", () => {
    expect(answersToSaved({ fields: { a: "Kopi Lane", c: "on" }, signature: "", initials: "" })).toEqual({
      "field-a": "Kopi Lane",
      "field-c": "on",
    });
  });

  it("keeps both pictures under their own keys when they are set", () => {
    expect(answersToSaved({ fields: {}, signature: "sig", initials: "ini" })).toEqual({ signature: "sig", initials: "ini" });
  });
});
