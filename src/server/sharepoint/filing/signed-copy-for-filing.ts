// One signed PDF the completion run made, as the filing queue needs it.
export interface SignedCopyForFiling {
  documentId: string;
  /** The document's own file name, such as "Deed.pdf". */
  fileName: string;
  sha256: string;
  size: number;
  /** True when the document was made from a generated document (a template). */
  fromGenerated: boolean;
}
