import { formatDate } from "@/lib/time/format-date";
import { categoryLabel } from "./category-label";

export interface VaultRow {
  id: string;
  name: string;
  source: string;
  category: string;
  date: string;
  /** The date as a number, so the Date column sorts by day and not by the words shown. */
  dateMs: number;
  status: string;
  href: string;
}

// The fields of a row from listVaultDocuments that the table needs.
export interface VaultDocumentInput {
  id: string;
  fileName: string;
  category: string | null;
  createdAt: Date;
  pipelineStatus: string;
  uploadedByName: string | null;
}

// The vault files as table rows: name, where they came from, category, the date added, and processing status.
export function toVaultRows(documents: readonly VaultDocumentInput[]): VaultRow[] {
  return documents.map((doc) => ({
    id: doc.id,
    name: doc.fileName,
    source: doc.uploadedByName ? "Uploaded by " + doc.uploadedByName : "Sent by the client",
    category: doc.category ? categoryLabel(doc.category) : "Not sorted",
    date: formatDate(doc.createdAt),
    dateMs: doc.createdAt.getTime(),
    status: doc.pipelineStatus,
    href: "/documents/vault/" + doc.id,
  }));
}
