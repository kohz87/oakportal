import type { OwnAnswers, OwnDocumentAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import { withoutKey } from "./without-key";

// The kinds of answers that are kept by question or list.
type ByKey = "masterValues" | "companyAnswers" | "people" | "peopleOrder" | "personAnswers";

// Gives one document an answer of its own, or with undefined takes it away, so the document has the default of the records again. No empty lists are left behind.
export function setOwnAnswer<K extends ByKey>(own: OwnAnswers, at: DocumentAt, kind: K, key: string, answer: NonNullable<OwnDocumentAnswers[K]>[string] | undefined): OwnAnswers {
  const mine = ownAnswers(own, at);
  const rest = withoutKey((mine[kind] ?? {}) as Record<string, unknown>, key);
  const list = answer === undefined ? rest : { ...rest, [key]: answer };
  return setOwnDocument(own, at, { ...withoutKey<unknown>(mine, kind), ...(Object.keys(list).length > 0 ? { [kind]: list } : {}) } as OwnDocumentAnswers);
}
