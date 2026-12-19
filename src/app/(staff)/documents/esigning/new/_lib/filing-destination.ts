export interface FilingDestinationInfo {
  /** The company's name for display; null when the envelope has no company (or the name is not known). */
  company: string | null;
  /** The folder path as crumbs, ending in the year of completion. */
  crumbs: string[];
  /** Whether the company has a linked SharePoint folder. */
  linked: boolean;
}

// Where the signed copies of an envelope will be filed, as the filing job decides it. A company with a linked folder goes to its
// folder (the path from the clients folder) › Signed documents › the year of completion (the year now is the best guess). Any other
// envelope goes to Ad hoc signing › the year.
export function filingDestination(input: {
  companyId: string | null;
  companyName: string | null;
  linkedFolders: Record<string, string>;
  year: number;
}): FilingDestinationInfo {
  const folder = input.companyId ? input.linkedFolders[input.companyId] : undefined;
  if (folder) {
    return { company: input.companyName, crumbs: [...folder.split(" › "), "Signed documents", String(input.year)], linked: true };
  }
  return { company: input.companyId ? input.companyName : null, crumbs: ["Ad hoc signing", String(input.year)], linked: false };
}
