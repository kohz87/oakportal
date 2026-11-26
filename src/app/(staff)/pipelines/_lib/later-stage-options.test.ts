import { describe, expect, it } from "vitest";
import { laterStageOptions } from "./later-stage-options";

describe("laterStageOptions", () => {
  it("offers only the stages after the given position", () => {
    const options = laterStageOptions(
      [
        { id: "a", name: "Company profile", position: 1 },
        { id: "b", name: "Risk review", position: 2 },
        { id: "c", name: "E-signing", position: 3 },
      ],
      2,
    );
    expect(options).toEqual([{ value: "c", label: "3. E-signing" }]);
  });
});
