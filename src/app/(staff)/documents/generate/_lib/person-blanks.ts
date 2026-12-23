import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import type { CompanyAsks } from "./batch-asks";

// The names of the details that the people picked for one company lack, and that its documents print.
export function personBlanks(people: ConfigureDetails[string]["people"], { questions, printed }: CompanyAsks): string[] {
  const details = questions.flatMap((question) => (question.type === "person" ? question.details : []));
  return details.filter(({ key }) => printed.has(key) && people[key]?.trim() === "").map(({ label }) => label);
}
