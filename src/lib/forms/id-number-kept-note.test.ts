import { describe, expect, it } from "vitest";
import { ID_NUMBER_KEPT_NOTE } from "./id-number-kept-note";

describe("ID_NUMBER_KEPT_NOTE", () => {
  it("tells a returning person the number is kept, not shown, and how to keep or change it", () => {
    expect(ID_NUMBER_KEPT_NOTE).toBe("We have the ID number you saved, but do not show it here. Leave this blank to keep it, or type a new one.");
  });
});
