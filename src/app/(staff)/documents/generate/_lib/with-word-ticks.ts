import { wordToDecide } from "@/lib/esigning/word-to-decide";
import type { SignPlan } from "./use-sign-plans";

// Who signs, with what the person said of the documents of a Word file: only to read, or, without that, something to settle in e-signing. onlyToRead: templates.
export function withWordTicks(plan: SignPlan, onlyToRead: readonly string[]): SignPlan {
  const { word, documents, problems } = plan;
  const ticked = (id: string) => word.includes(id) && onlyToRead.includes(id);
  return {
    ...plan,
    documents: documents.map((one) => (ticked(one.id) ? { ...one, toRead: true } : one)),
    problems: [...documents.flatMap(({ id, name }) => (word.includes(id) && !ticked(id) ? [wordToDecide(name)] : [])), ...problems],
  };
}
