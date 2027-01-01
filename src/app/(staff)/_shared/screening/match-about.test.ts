import { expect, it } from "vitest";
import { matchAbout } from "./match-about";

const HIT = { country: null, dateOfBirth: null, yearOfBirth: null, source: null };

it("says what a hit is in plain words, with only what Sentroweb gave", () => {
  expect(matchAbout({ ...HIT, category: "PEP", country: "Malaysia", yearOfBirth: "1961", source: "PEP" })).toBe("Politically exposed person · Malaysia · born 1961");
  expect(matchAbout({ ...HIT, category: "SIP", dateOfBirth: "1961-05-04", yearOfBirth: "1961", source: "Current Sanctions" })).toBe("Special interest person · born 4 May 1961 · Current Sanctions");
  expect(matchAbout({ ...HIT, category: "SIP", dateOfBirth: "00/05/1961" })).toBe("Special interest person · born 00/05/1961");
  expect(matchAbout({ ...HIT, category: "SIE" })).toBe("Special interest entity");
});
