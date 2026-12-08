// A folder offered when linking a company, as the page needs it.
export interface FolderChoice {
  id: string;
  name: string;
  webUrl: string;
}

export interface FolderCandidates {
  /** The words searched for (the company name without Pte. Ltd. and the like). */
  searchTerm: string;
  /** False when the library has no Clients folder yet. */
  hasClientsFolder: boolean;
  choices: FolderChoice[];
  /** The name a new folder would get. */
  newFolderName: string;
}
