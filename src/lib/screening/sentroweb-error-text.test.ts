import { expect, it } from "vitest";
import { SENTROWEB_ERROR_CODES } from "./sentroweb-error-codes";
import { sentrowebErrorText } from "./sentroweb-error-text";

it("has a sentence of its own for every code, without the code in it", () => {
  const texts = SENTROWEB_ERROR_CODES.map(sentrowebErrorText);
  expect(new Set(texts).size).toBe(SENTROWEB_ERROR_CODES.length);
  for (const text of texts) expect(text).toMatch(/^[A-Z][^_]+\.$/);
});

it("shows no unknown code, and nothing when there is none", () => {
  for (const code of ["ZZ_NEW_CODE", "constructor"]) expect(sentrowebErrorText(code)).toBe("The check could not finish.");
  expect(sentrowebErrorText(null)).toBeNull();
});
