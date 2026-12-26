const START = "here-";

// Whether a section was added to one document and is not of its template: from the library, or written there. Its id says so, and only such a one can be taken out of the document again.
export function isAddedSection(id: string): boolean {
  return id.startsWith(START);
}
