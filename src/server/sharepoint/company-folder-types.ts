// A folder offered when linking a company, as the page needs it.
export interface FolderChoice {
  id: string;
  name: string;
  webUrl: string;
}

export interface FolderCandidates {
  /** The words searched for (the company name without Pte. Ltd. and the like). */
  searchTerm: string;
  /** False when the library has no clients folder yet. */
  hasClientsFolder: boolean;
  /** The clients folder as people read it. */
  clientsName: string;
  /** A folder with the new folder's name is already in the clients folder, so none is offered to create. */
  suggestedExists: boolean;
  /** The folder this company is linked to in this library, or null. */
  linkedFolderId: string | null;
  choices: FolderChoice[];
  /** The name a new folder would get. */
  newFolderName: string;
}
