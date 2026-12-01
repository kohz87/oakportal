import { buildTriggerBody } from "@/lib/score/build-trigger-body";
import { appLink } from "./app-link";

// Tells Score how to write the answer so it reads like the app: dates, Singapore time, money and plain words.
export const ANSWER_STYLE =
  "Answer style: write dates like 1 Dec 2026, times like 1 Dec 2026, 14:05 in Singapore time, money like S$1,234.00, and plain words instead of codes.";

export interface AskPayloadInput {
  /** The id of the question's job link row. Score hands it back to post_score_reply as questionId. */
  questionId: string;
  question: string;
  path: string;
  title: string;
  companyName: string | null;
}

// The body for an Ask Score question: the question, where the person was, and the company name when one was open.
// recordId is the question's own id (never a company or person id), so the answer can be posted back to the right question.
export function buildAskPayload(input: AskPayloadInput): string {
  const details = ["Looking at: " + (input.title || input.path)];
  if (input.companyName) details.push("Company: " + input.companyName);
  details.push("Question: " + input.question);
  details.push(ANSWER_STYLE);
  return buildTriggerBody(
    {
      ref: "Ask Score",
      recordId: input.questionId,
      title: input.question,
      link: appLink(input.path),
      details,
    },
    "ASK_SCORE",
  );
}
