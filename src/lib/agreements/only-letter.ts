type Own = { generatedDocumentId: string; letterReady: boolean; letterHasText: boolean };
type Made = { id: string; isLetter: boolean; envelope: unknown };

// The document that goes for signing as an agreement's letter without a question, by its id: the only one that counts as its letter (its own, or one made from the same template), else its own when nothing was made for it. Null when the
// person has to say, also whenever another document made for it is in an envelope already.
export function onlyLetter(own: Own, documents: readonly Made[]): string | null {
  const counted = [...(own.letterReady || own.letterHasText ? [own.generatedDocumentId] : []), ...documents.filter(({ isLetter }) => isLetter).map(({ id }) => id)];
  const only = counted.length === 1 ? counted[0]! : documents.length === 0 ? own.generatedDocumentId : null;
  return documents.some(({ id, envelope }) => envelope && id !== only) ? null : only;
}
