// Which stored files are draft pictures that clean-up may remove. People choose the names of their own uploads, so the name
// and type are not enough: nothing but value rows may refer to the file. Every relation of StoredFile is listed here, and a
// test reads the schema to keep it so. The value rows are left to the caller: none (to delete) or no final one (backups).
import { DRAFT_FILE_NAMES } from "./draft-value-where";

export const DRAFT_FILE_WHERE = {
  name: { in: DRAFT_FILE_NAMES },
  mimeType: "image/png",
  deadlineProofs: { none: {} },
  documents: { none: {} },
  documentPages: { none: {} },
  documentDerivedFiles: { none: {} },
  headerLetterheads: { none: {} },
  footerLetterheads: { none: {} },
  logoLetterheads: { none: {} },
  docxGeneratedDocuments: { none: {} },
  pdfGeneratedDocuments: { none: {} },
  docxDocumentVersions: { none: {} },
  pdfDocumentVersions: { none: {} },
  esigningUploadedDocuments: { none: {} },
  specimenSignatures: { none: {} },
  specimenInitials: { none: {} },
  esigningArtifacts: { none: {} },
  formUploads: { none: {} },
  workspaceBackups: { none: {} },
};
