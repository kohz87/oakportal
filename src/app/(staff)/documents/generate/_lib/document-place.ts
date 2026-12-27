import type { DocumentAt } from "./document-at";

/** A place in a document of the batch. key: the question or list of people it is about, as the server names it (SetupProblem); blank: its first orange field. With neither, the top of the document. */
export type DocumentPlace = DocumentAt & { key?: string; blank?: boolean };
/** n: another one each time somebody asks to go there, so that the same place can be asked for twice. */
export type SoughtPlace = DocumentPlace & { n: number };
