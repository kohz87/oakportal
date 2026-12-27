import { expect, it } from "vitest";
import { missingAgreementText } from "./missing-agreement-text";

it("says once who has no agreement and what needs one", () => {
  expect(missingAgreementText(["Kopi Lane"], ["Master services agreement"])).toBe("Kopi Lane has no service agreement yet. The Master services agreement needs one.");
  expect(missingAgreementText(["Kopi Lane", "Harbour Kite"], ["Letter", "Notice"])).toBe("2 companies have no service agreement yet. The Letter and the Notice need one.");
});
