import { expect, it } from "vitest";
import { newFormResponsesLabel } from "./new-form-responses-label";

it("uses the singular for one and the plural otherwise", () => {
  expect(newFormResponsesLabel(1)).toBe("new form response waiting for review");
  expect(newFormResponsesLabel(2)).toBe("new form responses waiting for review");
});
