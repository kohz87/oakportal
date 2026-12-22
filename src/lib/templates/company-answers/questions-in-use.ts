import type { CompanyQuestion } from "./company-answer-types";

// The person and fee questions that supply at least one of these fields, each with only the details among them. A person is still asked for
// when a document needs their address but not their name: one pick fills both.
export function questionsInUse(questions: readonly CompanyQuestion[], fields: ReadonlySet<string>): CompanyQuestion[] {
  return questions.flatMap((question): CompanyQuestion[] => {
    if (question.type === "fee") return fields.has(question.key) ? [question] : [];
    const details = question.details.filter((detail) => fields.has(detail.key));
    return fields.has(question.key) || details.length > 0 ? [{ ...question, details }] : [];
  });
}
