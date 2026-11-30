import { buildTriggerBody } from "@/lib/score/build-trigger-body";
import { appLink } from "./app-link";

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
