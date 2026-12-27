import type { AuthorizedRepresentativeSnapshot } from "./representative-types";

// Whom an agreement names, from the two lists stored with it. A stored value that is no list, or holds something else, counts as nobody.
export function storedAgreementPeople(row: { authorizedRepresentativeSnapshots?: unknown; signerContactIds?: unknown } | null): { representatives: AuthorizedRepresentativeSnapshot[]; signerIds: string[] } {
  const listed = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  return {
    representatives: listed(row?.authorizedRepresentativeSnapshots).filter((one): one is AuthorizedRepresentativeSnapshot => typeof one === "object" && one !== null && !Array.isArray(one)),
    signerIds: listed(row?.signerContactIds).filter((id): id is string => typeof id === "string"),
  };
}
