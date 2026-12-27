import { endSentence } from "@/lib/labels/end-sentence";
import { folderCountLine } from "../_lib/folder-count-line";

export interface SharePointScopeNoteProps {
  /** The real name of the folder browsing starts in (the firm's Clients folder). */
  folderName: string;
  /** The entries on screen, so the count can name folders and PDFs when all of them are shown. */
  entries: { kind: "folder" | "pdf" }[];
  total: number;
  /** The folder holds more than was read. */
  more?: boolean;
}

// Above the list when no company is chosen: says the list is the folders and PDFs in the clients folder, then the count (none when it is empty:
// the empty box below says so).
export function SharePointScopeNote({ folderName, entries, total, more = false }: SharePointScopeNoteProps) {
  const lead = endSentence("No company chosen: showing the folders and PDFs in " + folderName);
  if (total === 0) return <p className="foot-note">{lead}</p>;
  const count = folderCountLine(entries, total, more);
  return <p className="foot-note">{lead + " " + count + "."}</p>;
}
