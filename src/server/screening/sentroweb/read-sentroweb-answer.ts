import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";
import type { SentrowebCategory, SentrowebMatch } from "@/lib/screening/sentroweb-match";
import { countTitles } from "./count-titles";
import { doesAnswerFit } from "./does-answer-fit";
import { isRecord } from "./is-record";
import { EXPECTED, LISTS } from "./selectors";
import { sendableSearch } from "./sendable-search";
import { toSentrowebMatch } from "./to-sentroweb-match";
import type { SentrowebAnswer, SentrowebSearch } from "./types";

const MOST_MATCHES = 25;

export interface SentrowebReading {
  status: "CLEAR" | "POSSIBLE_MATCH" | "ERROR";
  matchCount: number;
  /** At most 25 of each category; matchCount counts them all. */
  matches: SentrowebMatch[];
  /** Why there is no result, for ERROR only. */
  errorCode: SentrowebErrorCode | null;
}

// What a search found. A hit in the answer or in the headings of the page is a possible match, whatever else is wrong. It is clear only when both say zero for every category this kind of search has, and the
// answer is for exactly this search. Everything else is an error: nothing comes out clear by default.
export function readSentrowebAnswer(asked: SentrowebSearch, { json, titles }: Pick<SentrowebAnswer, "json" | "titles">): SentrowebReading {
  const search = sendableSearch(asked);
  const answer = Array.isArray(json) && json.length === 1 && isRecord(json[0]) ? json[0] : null;
  const listed: Partial<Record<SentrowebCategory, number>> = {};
  const matches: SentrowebMatch[] = [];
  for (const [key, category] of Object.entries(LISTS)) {
    const list = answer?.[key];
    if (!Array.isArray(list)) continue;
    listed[category] = list.length;
    matches.push(...list.slice(0, MOST_MATCHES).map((entry) => toSentrowebMatch(category, entry)));
  }
  const page = countTitles(titles);
  const categories = Object.values(LISTS);
  const matchCount = page.otherHits + categories.reduce((sum, category) => sum + Math.max(listed[category] ?? 0, page.counts[category] ?? 0), 0);
  if (matchCount > 0) return { status: "POSSIBLE_MATCH", matchCount, matches, errorCode: null };

  const failed = (errorCode: SentrowebErrorCode): SentrowebReading => ({ status: "ERROR", matchCount: 0, matches: [], errorCode });
  if (!answer) return failed(json === null || json === undefined ? "RESULT_MISMATCH" : "LAYOUT_CHANGED");
  if (!doesAnswerFit(answer, search)) return failed("RESULT_MISMATCH");
  const hasUnknownHits = Object.entries(answer).some(([key, value]) => !Object.hasOwn(LISTS, key) && Array.isArray(value) && value.length > 0);
  if (hasUnknownHits || categories.some((category) => listed[category] !== 0)) return failed("LAYOUT_CHANGED");
  if (titles.length === 0) return failed("RESULT_MISMATCH");
  // The heading for FATF is only there when a country was searched.
  const expected = EXPECTED[search.searchType];
  const isComplete = expected.every((category) => page.counts[category] === 0 || (category === "FATF" && !search.country && page.counts.FATF === undefined));
  if (page.isOdd || !isComplete || categories.some((category) => page.counts[category] !== undefined && !expected.includes(category))) return failed("LAYOUT_CHANGED");
  return { status: "CLEAR", matchCount: 0, matches: [], errorCode: null };
}
