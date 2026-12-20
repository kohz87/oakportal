import { describe, expect, it } from "vitest";
import { minSelectedMessage } from "./min-selected-message";

describe("minSelectedMessage", () => {
  it("plural and singular", () => {
    expect(minSelectedMessage("Fruit", 2)).toBe('Choose at least 2 for "Fruit".');
    expect(minSelectedMessage("Fruit", 1)).toBe('Choose at least 1 for "Fruit".');
  });

  it("no label wording", () => {
    expect(minSelectedMessage(null, 3)).toBe("Choose at least 3 for this question.");
  });
});
