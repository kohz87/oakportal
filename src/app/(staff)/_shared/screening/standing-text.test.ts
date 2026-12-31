import { expect, it } from "vitest";
import { standingText } from "./standing-text";

const PLAIN = { checkedOn: "2026-12-31", matchCount: 0, progress: null, failure: null };
const failure = { isSearched: true, reason: "ZZ why." };

it("a failed search is never clear and never hides a match", () => {
  expect(standingText("Director", { ...PLAIN, status: "Clear" })).toEqual({ pill: "Clear", line: "Director · last screened 31 Dec 2026" });
  expect(standingText("Director", { ...PLAIN, status: "Clear", failure })).toEqual({ pill: "No result", line: "Director · ZZ why. This is not a clear result." });
  expect(standingText("Director", { ...PLAIN, status: "Possible match", matchCount: 2, failure })).toEqual({ pill: "Possible match", line: "Director · last screened 31 Dec 2026 · 2 possible matches, nobody has decided yet · The last check gave no result: ZZ why." });
  expect(standingText("Director", { ...PLAIN, status: "Match", failure }).pill).toBe("Match");
});

it("a name the check did not get to keeps its status, with the reason", () => {
  expect(standingText("Director", { ...PLAIN, status: "Clear", failure: { ...failure, isSearched: false } })).toEqual({ pill: "Clear", line: "Director · last screened 31 Dec 2026 · Not checked: ZZ why." });
});
