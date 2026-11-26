import { buildTriggerBody } from "@/lib/score/build-trigger-body";
import { appLink } from "./app-link";

export interface AskPayloadInput {
  question: string;
  path: string;
  title: string;
  companyName: string | null;
}

// The body for an Ask Score question: the question, where the person was, and the company name when one was open.
export function buildAskPayload(input: AskPayloadInput): string {
  const details = ["Looking at: " + (input.title || input.path)];
  if (input.companyName) details.push("Company: " + input.companyName);
  details.push("Question: " + input.question);
  return buildTriggerBody({
    ref: "Ask Score",
    title: input.question,
    link: appLink(input.path),
    details,
  });
}
