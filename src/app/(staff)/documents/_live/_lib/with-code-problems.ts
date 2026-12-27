import { listCodeAnswers } from "@/lib/live-doc/list-code-answers";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { DeskAsks } from "./desk-types";

// The page's questions with what is wrong with the answers that hold a code (list-code-answers.ts), said as they are typed. What the page itself says of an answer goes first.
export function withCodeProblems(asks: DeskAsks, state: LiveState): DeskAsks {
  const codes = listCodeAnswers(state).flatMap(({ key, person, problem }) => (person ? [] : [[key, problem] as const]));
  return codes.length === 0 ? asks : { ...asks, problems: { ...Object.fromEntries(codes), ...asks.problems } };
}
