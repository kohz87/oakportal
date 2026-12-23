// What stands for a document, or for the signers of a company, when it is told whether two of them are the same: a mark for each part that leaves the house, by the part's
// name. label: what a person calls the part. mark null: a contact's detail this person may not see, so nothing is said of it.
export type DocumentSeal = Record<string, { label: string; mark: string | null }>;

// The seals of one company's envelope: each of its documents, and who signs.
export type CompanySeal = { documents: Record<string, DocumentSeal>; signers: DocumentSeal };
